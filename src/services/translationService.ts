import {
    downloadModel,
    getDownloadedModels,
    translate,
} from "react-native-mlkit-translate";
import {
    DEFAULT_SOURCE_LANGUAGE,
    getMlkitLanguageTag,
    SupportedLanguageCode,
} from "../utils/languageConfig";

export async function ensureTranslationModel(
  code: SupportedLanguageCode
): Promise<void> {
  try {
    const normalizedCode = getMlkitLanguageTag(code);
    const downloaded = await getDownloadedModels();
    if (!downloaded.includes(normalizedCode)) {
      await downloadModel(normalizedCode, false);
    }
  } catch (error) {
    throw new Error(
      `Translation model is not available for ${code}. Install the offline model before using translation.`
    );
  }
}

export async function translateText(
  text: string,
  sourceLanguageCode: SupportedLanguageCode,
  targetLanguageCode: SupportedLanguageCode
): Promise<string> {
  if (!text || text.trim().length === 0) {
    return "";
  }

  const sourceCode = getMlkitLanguageTag(sourceLanguageCode || DEFAULT_SOURCE_LANGUAGE);
  const targetCode = getMlkitLanguageTag(targetLanguageCode);

  try {
    return await translate(text, sourceCode, targetCode, false);
  } catch (error) {
    const message = (error as any)?.message || String(error);
    throw new Error(`Offline translation failed: ${message}`);
  }
}
