import type { ProjectFiles } from "./stackblitz-project";

/**
 * Opens `files` as a new StackBlitz project in a new tab. It posts the same
 * form as `openProject` of @stackblitz/sdk 1.11.1, without the dependency.
 */
export function openStackblitz(files: ProjectFiles, openFile = "src/App.tsx"): void {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = `https://stackblitz.com/run?file=${encodeURIComponent(openFile)}`;
  form.target = "_blank";
  form.setAttribute("rel", "noopener");
  form.style.display = "none";

  const add = (name: string, value: string) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.append(input);
  };
  add("project[title]", "Gridly example");
  add("project[description]", "A Gridly grid set up in the playground");
  add("project[template]", "node");
  for (const [path, contents] of Object.entries(files)) {
    add(`project[files][${path.replace(/\[/g, "%5B").replace(/\]/g, "%5D")}]`, contents);
  }

  document.body.append(form);
  form.submit();
  form.remove();
}
