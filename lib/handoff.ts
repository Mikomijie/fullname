// Carries the PDF picked on the welcome screen over to the study screen.
let waiting: File | null = null;

export const holdFile = (file: File) => {
  waiting = file;
};

export function takeFile() {
  const file = waiting;
  waiting = null;
  return file;
}
