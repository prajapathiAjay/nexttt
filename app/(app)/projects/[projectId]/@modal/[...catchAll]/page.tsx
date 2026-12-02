// Parallel route slots keep their last content during client-side navigation. Without this
// catch-all, navigating from an open task to another page in the project (e.g. "Edit")
// would leave the modal on top. Matching those URLs with `null` closes it.
// (The board itself, /projects/:id, can't be matched here: an optional catch-all would
// clash with the board's page.tsx. The Modal component handles that case itself.)
export default function CloseModal() {
  return null;
}
