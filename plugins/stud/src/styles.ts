import core from "./vault-css/arc-core.css"
import colors from "./vault-css/arc-colors.css"
import marks from "./vault-css/arc-marks.css"
import text from "./vault-css/arc-text.css"
import columns from "./vault-css/vendor-mcl.css"
import columnsPatch from "./vault-css/vendor-mcl-patch.css"
import tokens from "./styles/tokens.css"
import page from "./styles/page.css"
import article from "./styles/article.css"

// Сниппеты из хранилища лежат как есть; tokens.css после них задаёт цвета сайта.
export const styles = [core, colors, marks, text, columns, columnsPatch, tokens, page, article].join("\n")
