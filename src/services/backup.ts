import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export interface PickedTextFile {
  name: string;
  uri: string;
  content: string;
}

function formatBackupDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function exportJsonBackupFile(jsonContent: string): Promise<string> {
  const fileName = `magnanakaw-backup-${formatBackupDate(new Date())}.json`;
  const backupFile = new File(Paths.cache, fileName);

  backupFile.create({ intermediates: true, overwrite: true });
  await backupFile.write(jsonContent, { encoding: 'utf8' });

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Native sharing is not available on this device.');
  }

  await Sharing.shareAsync(backupFile.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: 'Export MAGNAnakaw Backup',
  });

  return backupFile.uri;
}

export async function pickTextFile(mimeTypes: string[]): Promise<PickedTextFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: mimeTypes.length > 0 ? mimeTypes : ['*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  const file = new File(asset.uri);
  const content = await file.text();

  return {
    name: asset.name,
    uri: asset.uri,
    content,
  };
}
