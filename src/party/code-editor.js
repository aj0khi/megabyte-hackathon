// <code-editor> wraps CodeMirror so lit-html can drive it with properties:
//   .value     the code to show
//   .readonly  spectators get a live, read-only view
//   .language  "python" | "c" | "cpp", for syntax highlighting
//   .resetKey  while editable, the editor keeps its own text (so typing isn't
//              clobbered by server echoes) until resetKey changes
// It fires `code-change` (detail: the new source) when the user types.
import { indentWithTab } from "@codemirror/commands"
import { cpp } from "@codemirror/lang-cpp"
import { python } from "@codemirror/lang-python"
import { indentUnit } from "@codemirror/language"
import { Compartment, EditorState } from "@codemirror/state"
import { oneDark } from "@codemirror/theme-one-dark"
import { keymap } from "@codemirror/view"
import { basicSetup, EditorView } from "codemirror"

const SYNTAX = { python, c: cpp, cpp }

const lock = (readonly) => [
  EditorState.readOnly.of(readonly),
  EditorView.editable.of(!readonly),
]

class CodeEditor extends HTMLElement {
  #view = null
  #mode = new Compartment()
  #syntax = new Compartment()
  #language = "python"
  #value = ""
  #readonly = true
  #resetKey = undefined
  #applying = false

  connectedCallback() {
    if (this.#view) return
    this.#view = new EditorView({
      parent: this,
      state: EditorState.create({
        doc: this.#value,
        extensions: [
          basicSetup,
          keymap.of([indentWithTab]),
          indentUnit.of("    "),
          this.#syntax.of(SYNTAX[this.#language]()),
          oneDark,
          this.#mode.of(lock(this.#readonly)),
          EditorView.updateListener.of((update) => {
            if (!update.docChanged || this.#applying || this.#readonly) return
            const source = update.state.doc.toString()
            this.dispatchEvent(
              new CustomEvent("code-change", { detail: source }),
            )
          }),
        ],
      }),
    })
  }

  set language(language) {
    if (language === this.#language || !SYNTAX[language]) return
    this.#language = language
    this.#view?.dispatch({
      effects: this.#syntax.reconfigure(SYNTAX[language]()),
    })
  }

  set value(value) {
    this.#value = value ?? ""
    if (this.#readonly) this.#replaceDoc()
  }

  set readonly(readonly) {
    if (readonly === this.#readonly) return
    this.#readonly = readonly
    this.#view?.dispatch({ effects: this.#mode.reconfigure(lock(readonly)) })
    this.#replaceDoc()
    if (!readonly) this.#view?.focus()
  }

  set resetKey(key) {
    if (key === this.#resetKey) return
    this.#resetKey = key
    this.#replaceDoc()
  }

  #replaceDoc() {
    const view = this.#view
    if (!view || view.state.doc.toString() === this.#value) return
    this.#applying = true
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: this.#value },
    })
    this.#applying = false
  }
}

customElements.define("code-editor", CodeEditor)
