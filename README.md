# Marginal: chat with your documents

Upload documents, ask questions, and see the exact words behind each answer. The sample documents describe an invented library.

![An answer with numbered notes and the quoted passages highlighted below it](docs/chat.png)

*This screenshot shows the real interface, but the answer comes from a stand-in for the AI services, not from the live model.*

**Live demo:** not deployed yet.

## What it does

- Sign up, log in and log out.
- Upload PDF, TXT and Markdown files up to 5 MB, with up to 20 documents for each user.
- Splits text into passages, creates embeddings and stores them in PostgreSQL with pgvector.
- Streams answers with numbered notes that quote the source passage. PDF notes include the page number.
- Is told to say "I don't know" when the documents do not contain the answer.
- Users can only list, search and delete their own documents.

## Tech stack

Next.js (App Router), React, TypeScript in strict mode, PostgreSQL with pgvector, Prisma, Better Auth, Claude for answers, Voyage AI for embeddings, Zod, Tailwind CSS and Vitest.

## Set up

You need Node.js 22.12 or newer (an even-numbered release), PostgreSQL with the pgvector extension, and API keys for Anthropic and Voyage AI. Both services can charge for use.

```bash
npm install
cp .env.example .env   # then fill in the values
npm run db:deploy      # create the tables
npm run dev
```

Open http://localhost:3000, sign up, and upload a file from `eval/sample-docs`.

## Tests

```bash
npm run lint
npm run typecheck
npm test               # splitting text, streaming, citations and validation
npm run test:db        # user separation and rate limits, needs the database
```

The tests never call the paid services. GitHub Actions runs them on every pull request.

## Evaluation

```bash
npm run eval           # calls the paid services
```

This asks 15 questions with known sources, plus 3 that the documents cannot answer. It reports how often the right passage was found, how often the app said "I don't know", the response time and the answer cost.

**Results:** not measured yet. The script has not been run against the live services.

The sample documents are short, so the results show whether search works at all. They do not predict accuracy on a large collection.

## Where things are

| Folder | Contents |
|---|---|
| `src/server` | Uploads, search, answers, limits and all database queries |
| `src/server/ingest` | Reading files and splitting them into passages |
| `src/lib` | Validation, and the format used to stream answers |
| `src/components` | Interface |
| `eval` | Sample documents, questions and the evaluation script |

## Design decisions

- **Citations come from the model's citation feature.** The model returns quotes taken from the passages it was given. The app does not ask it to write references itself, which it could get wrong.
- **Document text is kept apart from instructions.** Passages are sent as document blocks, and the instructions say to treat them as text to read. This lowers the risk of a document giving the model orders, but cannot remove it. The model has no tools, so it cannot act on anything.
- **The user filter is part of the search query,** and a test checks it with two users.
- **No relevant passage means no model call.** The app answers "I don't know" straight away.
- **There is no vector index.** With at most 20 documents for each user, comparing every passage is exact and simple. A larger collection would need one.
- **Rate limits are counted in the database,** 20 questions and 20 uploads an hour, so they hold across several servers.
- **Original files are not kept.** Only the extracted text is stored.

## Known limits

- Scanned PDFs are not supported, because they contain pictures and no text.
- Each question stands alone. The app does not remember earlier questions, and answers disappear when the page is reloaded.
- Large documents are processed during the upload, so they can take a while.
- The similarity cut-off in `src/server/search.ts` is a starting value that has not been tuned.
- No email verification or password reset.
