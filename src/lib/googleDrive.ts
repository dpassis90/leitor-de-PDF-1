import type { DriveFileItem } from '../types/study';

const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';

export interface DownloadedDrivePayload {
  kind: 'pdf' | 'image' | 'html' | 'text';
  fileName: string;
  mimeType: string;
  blob?: Blob;
  textContent?: string;
}

export async function listDriveFiles(params: {
  accessToken: string;
  filter: 'shared' | 'mine' | 'all';
  searchQuery?: string;
}): Promise<DriveFileItem[]> {
  const { accessToken, filter, searchQuery } = params;
  const clauses: string[] = [
    'trashed = false',
    "mimeType != 'application/vnd.google-apps.folder'",
  ];

  if (filter === 'shared') {
    clauses.push('sharedWithMe = true');
  } else if (filter === 'mine') {
    clauses.push("'me' in owners");
  }

  if (searchQuery && searchQuery.trim()) {
    const escaped = searchQuery.trim().replace(/'/g, "\\'");
    clauses.push(`name contains '${escaped}'`);
  }

  const url = new URL(DRIVE_FILES_API);
  url.searchParams.set('q', clauses.join(' and '));
  url.searchParams.set('pageSize', '40');
  url.searchParams.set('orderBy', 'modifiedTime desc');
  url.searchParams.set('supportsAllDrives', 'true');
  url.searchParams.set('includeItemsFromAllDrives', 'true');
  url.searchParams.set(
    'fields',
    'files(id,name,mimeType,shared,sharedWithMeTime,modifiedTime,size,webViewLink,owners(displayName,emailAddress))'
  );

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    if (res.status === 401) {
      throw new Error('Sessão do Google Drive expirada. Conecte novamente sua conta Google.');
    }
    throw new Error(`Erro ao listar arquivos do Google Drive (${res.status}): ${errText || res.statusText}`);
  }

  const data = (await res.json()) as { files?: Array<DriveFileItem & { sharedWithMeTime?: string }> };
  return (data.files || []).map((f) => ({
    ...f,
    shared: Boolean(f.shared || f.sharedWithMeTime),
  }));
}

export async function downloadDriveFile(
  accessToken: string,
  file: DriveFileItem
): Promise<DownloadedDrivePayload> {
  const mime = file.mimeType || '';

  // Google Docs -> export as clean HTML
  if (mime === 'application/vnd.google-apps.document') {
    const url = `${DRIVE_FILES_API}/${encodeURIComponent(file.id)}/export?mimeType=text/html&supportsAllDrives=true`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      throw new Error(`Não foi possível exportar o Google Doc "${file.name}".`);
    }
    const html = await res.text();
    return {
      kind: 'html',
      fileName: file.name,
      mimeType: mime,
      textContent: html,
    };
  }

  // Google Slides / Sheets -> export as PDF for direct reading & stylus annotation
  if (
    mime === 'application/vnd.google-apps.presentation' ||
    mime === 'application/vnd.google-apps.spreadsheet'
  ) {
    const url = `${DRIVE_FILES_API}/${encodeURIComponent(file.id)}/export?mimeType=application/pdf&supportsAllDrives=true`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      throw new Error(`Não foi possível exportar "${file.name}" para PDF.`);
    }
    const blob = await res.blob();
    return {
      kind: 'pdf',
      fileName: file.name.endsWith('.pdf') ? file.name : `${file.name}.pdf`,
      mimeType: 'application/pdf',
      blob,
    };
  }

  const mediaUrl = `${DRIVE_FILES_API}/${encodeURIComponent(file.id)}?alt=media&supportsAllDrives=true`;
  const res = await fetch(mediaUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Não foi possível baixar "${file.name}" do Google Drive.`);
  }

  if (mime === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    return {
      kind: 'pdf',
      fileName: file.name,
      mimeType: 'application/pdf',
      blob: await res.blob(),
    };
  }

  if (mime.startsWith('image/')) {
    return {
      kind: 'image',
      fileName: file.name,
      mimeType: mime,
      blob: await res.blob(),
    };
  }

  const text = await res.text();
  return {
    kind: mime === 'text/html' ? 'html' : 'text',
    fileName: file.name,
    mimeType: mime || 'text/plain',
    textContent: text,
  };
}

export async function overwriteDriveFile(params: {
  accessToken: string;
  fileId: string;
  body: Blob | string;
  contentType: string;
}): Promise<{ id: string; modifiedTime?: string }> {
  const { accessToken, fileId, body, contentType } = params;
  const res = await fetch(
    `${DRIVE_UPLOAD_API}/${encodeURIComponent(fileId)}?uploadType=media&supportsAllDrives=true`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': contentType,
      },
      body,
    }
  );

  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    if (res.status === 401) {
      throw new Error('Sessão do Google Drive expirada. Conecte novamente sua conta.');
    }
    if (res.status === 403) {
      throw new Error(
        'Sem permissão de escrita neste arquivo compartilhado no Google Drive. Você pode salvá-lo como novo arquivo na sua conta.'
      );
    }
    throw new Error(`Falha ao sobrescrever no Google Drive (${res.status}): ${msg || res.statusText}`);
  }

  return (await res.json()) as { id: string; modifiedTime?: string };
}

export async function createDriveFile(params: {
  accessToken: string;
  name: string;
  blob: Blob;
  mimeType: string;
}): Promise<{ id: string; name: string; webViewLink?: string }> {
  const { accessToken, name, blob, mimeType } = params;
  const metadata = { name, mimeType };
  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', blob, name);

  const res = await fetch(
    `${DRIVE_UPLOAD_API}?uploadType=multipart&fields=id,name,webViewLink`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: form,
    }
  );

  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    throw new Error(`Falha ao criar arquivo no Google Drive (${res.status}): ${msg || res.statusText}`);
  }

  return (await res.json()) as { id: string; name: string; webViewLink?: string };
}
