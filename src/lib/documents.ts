import type { Prisma, PrismaClient } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";
import type { DocumentPayload } from "@/lib/types";
import {
  createDocument as createMemoryDocument,
  getDocument as getMemoryDocument,
  updateDocument as updateMemoryDocument
} from "@/lib/store";

const DEMO_EMAIL = process.env.NEXT_PUBLIC_DEMO_EMAIL ?? "dev@penpal.ai";

export const DEFAULT_DOCUMENT_JSON: Record<string, unknown> = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Your draft starts here" }]
    },
    {
      type: "paragraph",
      content: [{ type: "text", text: "Write naturally. Highlight text to ask AI questions or request edits." }]
    }
  ]
};

interface DbDocumentLike {
  id: string;
  title: string;
  contentJson: unknown;
  plainText: string;
  updatedAt: Date;
}

function toPayload(document: DbDocumentLike): DocumentPayload {
  return {
    id: document.id,
    title: document.title,
    contentJson: (document.contentJson ?? DEFAULT_DOCUMENT_JSON) as Record<string, unknown>,
    plainText: document.plainText,
    updatedAt: document.updatedAt.toISOString()
  };
}

async function getOrCreateDemoOwner(prisma: PrismaClient): Promise<string> {
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL.toLowerCase() },
    create: { email: DEMO_EMAIL.toLowerCase() },
    update: {}
  });

  return user.id;
}

export async function createDocumentRecord(input?: {
  id?: string;
  title?: string;
  contentJson?: Record<string, unknown>;
  plainText?: string;
}): Promise<DocumentPayload> {
  const prisma = getPrisma();

  if (prisma) {
    try {
      const ownerId = await getOrCreateDemoOwner(prisma);
      const id = input?.id;

      if (id) {
        const document = await prisma.document.upsert({
          where: { id },
          create: {
            id,
            ownerId,
            title: input?.title ?? "Untitled Draft",
            contentJson: (input?.contentJson ?? DEFAULT_DOCUMENT_JSON) as Prisma.InputJsonValue,
            plainText: input?.plainText ?? ""
          },
          update: {
            title: input?.title ?? "Untitled Draft",
            contentJson: (input?.contentJson ?? DEFAULT_DOCUMENT_JSON) as Prisma.InputJsonValue,
            plainText: input?.plainText ?? ""
          }
        });

        return toPayload(document);
      }

      const document = await prisma.document.create({
        data: {
          ownerId,
          title: input?.title ?? "Untitled Draft",
          contentJson: (input?.contentJson ?? DEFAULT_DOCUMENT_JSON) as Prisma.InputJsonValue,
          plainText: input?.plainText ?? ""
        }
      });

      return toPayload(document);
    } catch {
      // Fall through to in-memory persistence.
    }
  }

  return createMemoryDocument({
    id: input?.id,
    title: input?.title,
    contentJson: input?.contentJson ?? DEFAULT_DOCUMENT_JSON,
    plainText: input?.plainText ?? ""
  });
}

export async function getDocumentRecord(id: string): Promise<DocumentPayload | null> {
  const prisma = getPrisma();

  if (prisma) {
    try {
      const document = await prisma.document.findUnique({
        where: { id },
        select: {
          id: true,
          title: true,
          contentJson: true,
          plainText: true,
          updatedAt: true
        }
      });

      if (!document) {
        return null;
      }

      return toPayload(document);
    } catch {
      // Fall through to in-memory persistence.
    }
  }

  return getMemoryDocument(id);
}

export async function updateDocumentRecord(
  id: string,
  input: Pick<DocumentPayload, "contentJson" | "plainText"> & { title?: string }
): Promise<DocumentPayload | null> {
  const prisma = getPrisma();

  if (prisma) {
    try {
      const document = await prisma.document.update({
        where: { id },
        data: {
          title: input.title,
          contentJson: input.contentJson as Prisma.InputJsonValue,
          plainText: input.plainText,
          version: {
            increment: 1
          }
        },
        select: {
          id: true,
          title: true,
          contentJson: true,
          plainText: true,
          updatedAt: true
        }
      });

      return toPayload(document);
    } catch {
      // Fall through to in-memory persistence.
    }
  }

  return updateMemoryDocument(id, input);
}
