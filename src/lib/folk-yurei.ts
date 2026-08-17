import type { ThemeRegistration } from "@pierre/diffs";

/**
 * folk-yurei, ported from the Neovim colorscheme at folksoftware/nvim
 * (lua/folk/palettes/yurei.lua, MIT (c) folk.lol).
 *
 * Scope choices follow that repo's own group definitions rather than being
 * invented here:
 *   syntax.lua      String -> string, Number/Boolean/Constant -> constant,
 *                   Delimiter -> fg_subtle, Comment -> fg_comment
 *   treesitter.lua  @property -> fg_primary, @punctuation.bracket -> fg_subtle
 *
 * Only a compact set of UI `colors` keys is defined: @pierre/theming derives
 * the remaining surface colors from a resolved theme, so restating all 117 keys
 * that pierre-dark.json carries would add drift without adding control.
 */

const palette = {
  cursor: "#c1faf5",
  variable: "#678986",
  special: "#429f8e",
  keyword: "#429f8e",
  constant: "#c1faf5",
  type: "#c1faf5",
  string: "#3a816d",
  operator: "#678986",
  fn: "#429f8e",
  fgPrimary: "#cce4f8",
  fgSecondary: "#b8cfe5",
  fgComment: "#73717c",
  fgSubtle: "#5c5a64",
  fgNontext: "#45444c",
  borderStrong: "#2f4d4b",
  border: "#283f3d",
  bgPrimary: "#0e0e0e",
  bgElevated: "#0a0a0a",
  bgSunken: "#060606",
} as const;

export const FOLK_YUREI = "folk-yurei";

export const folkYurei: ThemeRegistration = {
  name: FOLK_YUREI,
  displayName: "folk yurei",
  type: "dark",
  colors: {
    "editor.background": palette.bgPrimary,
    "editor.foreground": palette.fgPrimary,
    foreground: palette.fgPrimary,
    focusBorder: palette.borderStrong,
    "editor.selectionBackground": palette.border,
    "editor.lineHighlightBackground": palette.bgElevated,
    "editorCursor.foreground": palette.cursor,
    "editorLineNumber.foreground": palette.fgNontext,
    "editorLineNumber.activeForeground": palette.fgSecondary,
    "editorIndentGuide.background": palette.bgSunken,
    "editorIndentGuide.activeBackground": palette.border,
    // The observer only ever renders whole files, but the diff surface reads
    // these when a diff is shown, and deriving them from a green-forward
    // palette without stating them produces poor contrast.
    "diffEditor.insertedTextBackground": "#3a816d26",
    "diffEditor.deletedTextBackground": "#73717c26",
    "textLink.foreground": palette.special,
    "textLink.activeForeground": palette.cursor,
  },
  tokenColors: [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: palette.fgComment, fontStyle: "italic" },
    },
    {
      // JSON object keys. Kept at fg_primary so the key column stays the
      // brightest thing in a record, which is how the nvim theme reads.
      scope: [
        "support.type.property-name.json",
        "meta.object-literal.key",
        "variable.other.property",
        "entity.name.tag.yaml",
      ],
      settings: { foreground: palette.fgPrimary },
    },
    {
      scope: ["string", "string.quoted", "constant.other.symbol"],
      settings: { foreground: palette.string },
    },
    {
      scope: ["constant.character.escape", "string.regexp"],
      settings: { foreground: palette.special },
    },
    {
      scope: [
        "constant.numeric",
        "constant.language",
        "constant.language.boolean",
        "constant.language.null",
        "constant.other",
      ],
      settings: { foreground: palette.constant },
    },
    {
      scope: ["punctuation", "meta.brace", "punctuation.separator"],
      settings: { foreground: palette.fgSubtle },
    },
    {
      scope: ["keyword", "storage", "storage.type", "keyword.control"],
      settings: { foreground: palette.keyword },
    },
    {
      scope: ["entity.name.function", "support.function", "meta.function-call"],
      settings: { foreground: palette.fn },
    },
    {
      scope: [
        "entity.name.type",
        "entity.name.class",
        "support.type",
        "support.class",
      ],
      settings: { foreground: palette.type },
    },
    {
      scope: ["variable", "variable.other", "meta.definition.variable"],
      settings: { foreground: palette.variable },
    },
    {
      scope: ["keyword.operator", "punctuation.accessor"],
      settings: { foreground: palette.operator },
    },
    {
      scope: ["entity.name.tag", "entity.other.attribute-name"],
      settings: { foreground: palette.keyword },
    },
    {
      scope: ["invalid", "invalid.illegal"],
      settings: { foreground: palette.fgPrimary },
    },
  ],
};
