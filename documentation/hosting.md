# Hosting Sipic

The hosted version is the same studio with accounts, web pages and an address Claude can connect to. Everything for it is in `cloud/`.

| Part | What it does |
| --- | --- |
| `server.ts`, `pages.ts`, `site/` | The website, accounts, films pages and file links |
| `oauth.ts` | Lets Claude act for an account after its owner presses Allow |
| `tools.ts` | The studio's tools, without anything that touches a personal computer |
| `plugin.ts`, `skill/` | The file people add to Claude: the `/sipic` command, its eight step-by-step guides and the connection |
| `pay.ts` | Optional: asks for a payment through Razorpay before the file is downloaded |
| `browser.ts` | A separate container that opens product websites. It holds no account data |
| `compose.yml`, `Dockerfile`, `Caddyfile` | The server setup, with an automatic HTTPS certificate |

## Put the public pages on Vercel

`vercel.json` builds only the home, service, privacy and terms pages, with `cloud/static.ts`. Import the GitHub repository in Vercel and leave Root Directory empty, which means the main folder. Choosing `app` or `cloud` gives the same site, because each has its own copy of the settings; change all three `vercel.json` files together. Accounts, the Claude connection and film making need the full service below. The site passes those addresses on to it, so people only ever see one address: `dest` in the three `vercel.json` files says where the service is.

## Run the full service on your own computer

This needs Docker (on a Mac, `colima` and `docker compose`) and a free ngrok account. It works while the computer is awake and online.

```sh
cloud/home.sh start sipic.example.com none   # the public address, no sign-in
cloud/home.sh invite                         # only with sign-in: a code for one new account
cloud/home.sh status
cloud/home.sh stop
```

With `none`, everyone who connects gets a private space of their own, and anyone who knows the address can use this computer to make films, within the limits below. Set the same value in the three `vercel.json` build commands, so the public pages say the same. The service runs in closed containers and listens on this computer only; ngrok brings visitors to it. Put the ngrok address in `dest` once, it stays the same. The free ngrok plan has a monthly data limit, so move to a server when more people use it.

## Sipic as an MCP service

The full service is one hosted MCP address, `https://your-domain/mcp` (Streamable HTTP). The page `/service` explains it to visitors, with the settings for each AI app.

- **With Allow:** Claude, ChatGPT, VS Code, Cursor and programs on the person's own computer can sign in. `knownApp` in `cloud/oauth.ts` lists where a sign-in may return to. An app that is not in the list uses a key.
- **With an access key:** for code and every other app. People make one at `/keys` and send it as `Authorization: Bearer <key>`. A key is shown once, only its hash is stored, and each space can have five. The page shows when a key was last used and how many requests it made. Deleting it stops it at once.

Keys open the same private space, with the same limits, as a connection made with Allow. Without sign-in, making a first key also makes a new space; one address can do that 12 times an hour.

## Ask for a payment before the download

Off until you turn it on. In a terminal, on the computer that runs the service:

```sh
cloud/home.sh pay        # asks for your Razorpay key id, key secret and price
cloud/home.sh start      # starts again with payment on
cloud/home.sh pay off    # free again after the next start
```

The keys come from the Razorpay dashboard, under Account & Settings, API keys. Try it with test keys first. They are kept in `cache/home/pay.env`, which is never uploaded. A buyer presses Pay, pays on Razorpay's page, and comes back to a private download link that keeps working. Sipic checks Razorpay's signature before it hands over the file.

This protects the file only. Anyone who already knows the connection address can still add it to Claude by hand, and if this repository is public the guides can be read in it.

## Put it on a server

Use a Linux server with Docker, 4 cores and 16 GB of memory. Point the domain and its `www` name at the server, open ports 80 and 443, copy this folder without `projects`, `node_modules`, `.venv`, `cache` and `config`, and run:

    SIPIC_DOMAIN=example.com docker compose -f cloud/compose.yml up -d --build

Settings, all optional: `SIPIC_SIGNUP` (`invite`, `open`, or `none` for no sign-in), `SIPIC_JOBS_AT_ONCE` (3) and `SIPIC_FILMS_PER_DAY` (40) for everyone together, `SIPIC_FILMS_PER_MONTH` (10), `SIPIC_CONTACT` (an email address to show on the site).

## Run it

    docker compose -f cloud/compose.yml exec -u node app node cloud/admin.ts invite 5
    docker compose -f cloud/compose.yml exec -u node app node cloud/admin.ts users
    docker compose -f cloud/compose.yml exec -u node app node cloud/admin.ts reset person@example.com
    docker compose -f cloud/compose.yml exec -u node app node cloud/admin.ts films person@example.com 50

There is no email sending yet: a forgotten password needs the `reset` command, and email addresses are not verified. Keep sign-up on `invite` until both exist. All data is in the `sipic_data` volume; back it up.

## Limits to know

- One film renders at a time. Others wait their turn.
- YouTube and Instagram often refuse downloads from servers. People then add the file on their project page.
- Remotion, the drawing engine, is free for companies of up to 3 people. Larger ones need its paid licence.
- Hindi voices are Mac voices and are not on the server.
