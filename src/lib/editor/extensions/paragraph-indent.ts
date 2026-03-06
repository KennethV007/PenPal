import { Extension } from "@tiptap/core";

const INDENT_STEP = 24;
const MIN_INDENT = 0;
const MAX_INDENT = 7;

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    paragraphIndent: {
      indent: () => ReturnType;
      outdent: () => ReturnType;
      setIndent: (indent: number) => ReturnType;
    };
  }
}

function clampIndent(value: number): number {
  return Math.max(MIN_INDENT, Math.min(MAX_INDENT, value));
}

export const ParagraphIndent = Extension.create({
  name: "paragraphIndent",

  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading"],
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => {
              const styleValue = element.style.marginLeft;
              const px = Number.parseFloat(styleValue.replace("px", ""));
              if (Number.isNaN(px) || px <= 0) {
                return 0;
              }

              return clampIndent(Math.round(px / INDENT_STEP));
            },
            renderHTML: (attributes) => {
              const indent = Number(attributes.indent ?? 0);
              if (!indent) {
                return {};
              }

              return { style: `margin-left: ${indent * INDENT_STEP}px` };
            }
          }
        }
      }
    ];
  },

  addCommands() {
    return {
      setIndent:
        (indent) =>
        ({ state, commands }) => {
          const level = clampIndent(indent);
          const blockType = state.selection.$from.parent.type.name === "heading" ? "heading" : "paragraph";
          return commands.updateAttributes(blockType, { indent: level });
        },
      indent:
        () =>
        ({ state, commands }) => {
          const current = Number(state.selection.$from.parent.attrs.indent ?? 0);
          const blockType = state.selection.$from.parent.type.name === "heading" ? "heading" : "paragraph";
          return commands.updateAttributes(blockType, { indent: clampIndent(current + 1) });
        },
      outdent:
        () =>
        ({ state, commands }) => {
          const current = Number(state.selection.$from.parent.attrs.indent ?? 0);
          const blockType = state.selection.$from.parent.type.name === "heading" ? "heading" : "paragraph";
          return commands.updateAttributes(blockType, { indent: clampIndent(current - 1) });
        }
    };
  }
});
