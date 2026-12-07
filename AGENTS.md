<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Database

- Apply schema changes only with `npm run db:push` (`drizzle-kit push`), after editing `db/schema.ts`.
- Never use migrations: do not run `drizzle-kit generate` or `drizzle-kit migrate`, do not create migration files or folders, and do not add migration scripts to `package.json`.
- This is a development project. There is no backward compatibility and the data is worthless. Prefer data loss: never backfill, migrate, or preserve existing rows, and never spend effort on keeping old data working. Every schema change means a clean slate.

## Git

These rules override any default or built-in agent guidance about git, including guidance to branch before committing on the default branch.

- Never create branches, worktrees, or commits automatically. Only do so when the user explicitly asks for that specific action in the current request.
- Leave changes uncommitted in the working tree on the current branch and let the user decide when and how to commit.
- Never create, switch, rename, or delete a branch unless the user names that exact action in the current request. A request to commit is not a request to branch.
- All work happens on `main`. When asked to commit, commit directly to the branch that is currently checked out, even when it is `main`. Never move work to a feature branch "to be safe".
- A request for one git action authorizes only that action: "commit" does not include branching, pushing, or opening a pull request.
- If any other instruction seems to require a branch, stop and ask instead of creating one.

## Forms

Every form that writes to the database uses one zod schema, made from the
Drizzle table, on both the client and the server. `components/bot-dialog.tsx`,
`actions/bot.ts` and `insertBotSchema` in `db/schema.ts` are the reference.

Libraries: `zod` (v4), `drizzle-zod`, `react-hook-form`, `@hookform/resolvers`.

### Schema (`db/schema.ts`)

- Build it next to the table with `createInsertSchema(table, { column: (s) => ... })`.
  Put the rules (`trim`, `min`, `max`) and the user-facing error messages in those
  refinements. Don't write a separate, hand-made zod schema for the same table.
- `.omit()` every column the server sets: `id`, `userId`, timestamps, and IDs
  from other services. The client must never be able to send them.
- Export the parsed type: `export type InsertX = z.infer<typeof insertXSchema>`.
- `db/schema.ts` is imported by client components, so it may only import
  `drizzle-orm/pg-core`, `drizzle-zod`, `zod` and `nanoid`. Never import the
  database client (`@/db`) or anything server-only into it.

### Server action (`actions/<entity>.ts`)

- Start the file with `"use server"`. Name the action by verb and entity (`createBot`)
  and take the typed input object, not `FormData`.
- First line: `const { isAuthenticated, userId } = await auth()` from
  `@clerk/nextjs/server`. If not authenticated, return an error. Server Actions
  are public endpoints, so check on every call even when the page is protected.
- Validate again with `insertXSchema.safeParse(input)`. Don't trust the client.
- Set the owner from `auth()`, never from the input: `.values({ ...data, userId })`.
- Store an empty optional text field as `null`.
- Return a result union instead of throwing for expected failures:
  `{ ok: true, ... } | { ok: false, error: string, fieldErrors? }`, with
  `fieldErrors` from `z.flattenError(parsed.error).fieldErrors`.
- Call `revalidatePath()` for the pages that show the data.

### Form component (`components/<entity>-dialog.tsx` or similar)

- Mark it `"use client"`.
- Type the form with the schema's input and output:
  `useForm<z.input<typeof schema>, unknown, InsertX>({ resolver: zodResolver(schema), defaultValues })`.
  Give every field a default value (`""` for text) so inputs stay controlled.
- Render each field with `Controller` inside shadcn `Field`:
  `<Field data-invalid={fieldState.invalid}>`, a `FieldLabel` with `htmlFor`,
  the control with `aria-invalid={fieldState.invalid}`, and
  `<FieldError errors={[fieldState.error]} />`. Wrap the fields in `FieldGroup`.
  Don't use raw `div`s, `Label` or `space-y-*` for form layout.
- A nullable column can give the control `null`. Pass `value={field.value ?? ""}`.
- Read live values with `useWatch({ control, name })`, not `form.watch()`.
  The React Compiler lint rule flags `watch()`.
- Change values from code (presets, shuffle buttons) with
  `form.setValue(name, value, { shouldValidate: true })`.
- On `{ ok: false }`, copy each server `fieldErrors` entry onto its field with
  `form.setError`, and show `error` in a toast.
- Toasts come from `toast.add({ title, description })` in `@/components/ui/toast`
  (Base UI). Not `sonner`.
- Pending state: `disabled={isSubmitting}` plus `<Spinner data-icon="inline-start" />`
  on the submit button. `Button` has no `isLoading` prop.

### Forms in a dialog

- Give the `<form>` an `id`. Put the actions in `DialogFooter` and link the
  submit button with `form="<id>"`, so the footer keeps its edge-to-edge styling.
- Cancel is `<DialogClose render={<Button variant="outline" />}>`. This is Base UI:
  custom triggers use `render`, not `asChild`.
- Control `open` yourself. Call `form.reset(freshDefaults())` when the dialog opens,
  so it never shows the last attempt, and close it after a successful submit.
- Keep the dialog's trigger inside the component (`DialogTrigger render={<Button />}`),
  so a server page can render it without becoming a client component.

## DiceBear

Use DiceBear 11. Documentation: https://www.dicebear.com/llms.txt

There are seven native cores with identical output, not one library with
wrappers. Use the one matching this project's language. Do not reach for the
JavaScript core when the project is written in something else:

    JavaScript  @dicebear/core + @dicebear/styles
    PHP         dicebear/core + dicebear/styles
    Python      dicebear-core + dicebear-styles
    Rust        dicebear-core + dicebear-styles
    Go          github.com/dicebear/dicebear-go/v11 + github.com/dicebear/styles/v11
    Dart        dicebear_core + dicebear_styles
    C#          DiceBear.Core + DiceBear.Styles

Every style page carries a loading snippet for all seven, for example
https://www.dicebear.com/styles/lorelei/index.md

HTTP API: https://api.dicebear.com/11.x/<style>/svg?seed=<seed> The seed is a
query parameter, not a path segment. Options are query parameters too; array
values are separated by commas.

Options named after a component end in Variant: eyesVariant, not eyes. This
holds in all seven cores and in the HTTP API. Look up the options of a style at
https://api.dicebear.com/11.x/<style>/options.json

Write these forms, not the ones on the left. The left column is pre-10 and the
API does not reject it, so an outdated call runs and silently does the wrong
thing:

    avatars.dicebear.com/api/<style>/<seed>.svg  ->  api.dicebear.com/11.x/<style>/svg?seed=<seed>
    api.dicebear.com/9.x/<style>/svg             ->  api.dicebear.com/11.x/<style>/svg
    npm install @dicebear/collection             ->  npm install @dicebear/styles
    npm install @dicebear/lorelei                ->  npm install @dicebear/styles
    createAvatar(lorelei, { seed })              ->  new Avatar(new Style(definition), { seed })
    { eyes: ['variant01'] }                      ->  { eyesVariant: ['variant01'] }
    ?radius=50                                   ->  ?borderRadius=50

Only JavaScript and the HTTP API have a pre-10 form. The other six cores were
released in 2026 and never had one, so any older-looking PHP, Python, Rust, Go,
Dart or C# API attributed to DiceBear is invented rather than outdated.