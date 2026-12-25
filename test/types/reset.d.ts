// What the browser does and TypeScript does not say: the event `reset` is sent at a form. www/lib/core.js asks the form if it is still in the page.
interface DocumentEventMap { reset: Event & { readonly target: HTMLFormElement } }
