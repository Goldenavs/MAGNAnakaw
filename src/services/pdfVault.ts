import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';

export interface StoredPdf {
  title: string;
  localUri: string;
  sizeBytes: number;
}

const PDF_DIRECTORY_NAME = 'pdfs';

function sanitizeFileName(rawName: string): string {
  const cleaned = rawName
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');

  const base = cleaned.length > 0 ? cleaned : 'document.pdf';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

function extractPdfTitle(rawName: string): string {
  const withoutExt = rawName
    .trim()
    .replace(/\.pdf$/i, '')
    .trim();
  return withoutExt.length > 0 ? withoutExt : 'Untitled PDF';
}

export async function pickAndStorePdf(): Promise<StoredPdf | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/pdf',
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  const pdfDir = new Directory(Paths.document, PDF_DIRECTORY_NAME);
  pdfDir.create({ intermediates: true, idempotent: true });

  const uniqueFileName = `${Date.now()}-${sanitizeFileName(asset.name)}`;
  const sourceFile = new File(asset.uri);
  const destinationFile = new File(pdfDir, uniqueFileName);

  await sourceFile.copy(destinationFile, { overwrite: true });

  const sizeBytes = destinationFile.size > 0 ? destinationFile.size : (asset.size ?? 0);

  return {
    title: extractPdfTitle(asset.name),
    localUri: destinationFile.uri,
    sizeBytes,
  };
}

export async function deleteStoredPdf(localUri: string): Promise<void> {
  if (!localUri.trim()) {
    return;
  }

  try {
    const file = new File(localUri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignore errors when the file no longer exists or the URI is invalid.
  }
}
