export interface GoogleDocSnapshot {
  documentId: string;
  title: string;
  text: string;
  sourceUrl: string;
  syncedAt: string;
}

interface TextRun {
  content?: string;
}

interface ParagraphElement {
  textRun?: TextRun;
}

interface Paragraph {
  elements?: ParagraphElement[];
}

interface TableCell {
  content?: StructuralElement[];
}

interface TableRow {
  tableCells?: TableCell[];
}

interface Table {
  tableRows?: TableRow[];
}

interface TableOfContents {
  content?: StructuralElement[];
}

interface StructuralElement {
  paragraph?: Paragraph;
  table?: Table;
  tableOfContents?: TableOfContents;
}

interface GoogleDocsResponse {
  title?: string;
  body?: {
    content?: StructuralElement[];
  };
}

function extractTextFromParagraph(paragraph: Paragraph): string {
  const raw = (paragraph.elements ?? [])
    .map((element) => element.textRun?.content ?? "")
    .join("")
    .replace(/\u000b/g, "\n");

  return raw;
}

function extractTextFromElements(elements: StructuralElement[]): string {
  const chunks: string[] = [];

  for (const element of elements) {
    if (element.paragraph) {
      const paragraphText = extractTextFromParagraph(element.paragraph);
      if (paragraphText) {
        chunks.push(paragraphText);
      }
      continue;
    }

    if (element.table?.tableRows) {
      for (const row of element.table.tableRows) {
        for (const cell of row.tableCells ?? []) {
          if (cell.content?.length) {
            chunks.push(extractTextFromElements(cell.content));
          }
        }
      }
      continue;
    }

    if (element.tableOfContents?.content?.length) {
      chunks.push(extractTextFromElements(element.tableOfContents.content));
    }
  }

  return chunks.join("").replace(/\n{3,}/g, "\n\n").trim();
}

export async function fetchGoogleDocSnapshot(documentId: string, accessToken: string): Promise<GoogleDocSnapshot> {
  const response = await fetch(`https://docs.googleapis.com/v1/documents/${encodeURIComponent(documentId)}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`
    },
    cache: "no-store"
  });

  if (!response.ok) {
    const message = await response.text().catch(() => "Unable to fetch document from Google Docs API.");
    throw new Error(`Google Docs API error (${response.status}): ${message}`);
  }

  const payload = (await response.json()) as GoogleDocsResponse;
  const title = payload.title?.trim() || "Untitled Google Doc";
  const text = extractTextFromElements(payload.body?.content ?? []);

  return {
    documentId,
    title,
    text,
    sourceUrl: `https://docs.google.com/document/d/${documentId}/edit`,
    syncedAt: new Date().toISOString()
  };
}
