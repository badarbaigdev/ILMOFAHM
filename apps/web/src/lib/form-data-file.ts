/**
 * Read file uploads from FormData in server actions.
 * Do not use `instanceof File` — the File global is not always defined in Node.
 */

export type FormDataUploadedFile = {
  name: string;
  size: number;
  text: () => Promise<string>;
};

export function getFormDataUploadedFile(
  formData: FormData,
  fieldName: string,
): FormDataUploadedFile | null {
  const value = formData.get(fieldName);
  if (typeof value !== "object" || value === null) {
    return null;
  }

  if (typeof File !== "undefined" && value instanceof File) {
    return {
      name: value.name,
      size: value.size,
      text: () => value.text(),
    };
  }

  const candidate = value as {
    name?: unknown;
    size?: unknown;
    text?: unknown;
  };

  if (
    typeof candidate.name === "string" &&
    typeof candidate.size === "number" &&
    typeof candidate.text === "function"
  ) {
    const textFn = candidate.text as () => Promise<string>;
    return {
      name: candidate.name,
      size: candidate.size,
      text: () => textFn.call(value),
    };
  }

  return null;
}
