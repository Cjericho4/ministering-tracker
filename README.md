# Ministering Tracker

A self-hosted web app for tracking ministering interviews and family assignments. Built for LDS ward leadership to coordinate interviews, track family contact status, and manage action items.

![Docker Pulls](https://img.shields.io/docker/pulls/cjericho4/ministering-tracker)
![Docker Image Size](https://img.shields.io/docker/image-size/cjericho4/ministering-tracker/latest)

## Features

- 📋 **Companionship Management** — Track members and their assigned families
- 📅 **Interview Scheduling** — Set date/time, auto-log completion
- ⭐ **Action Items** — Star families needing follow-up, track resolution
- 🔄 **Quarter Rollover** — Copy data to new quarter with reset statuses
- 📱 **Mobile Friendly** — Dark theme, responsive design
- 🔐 **Password Protected** — Simple single-password auth (no accounts needed)
- 📥 **Import API** — Bulk import companionships via REST endpoint

## Quick Start

### Docker (Recommended)

```bash
# Create a directory for the app
mkdir ministering-tracker && cd ministering-tracker

# Download docker-compose.yml
curl -O https://raw.githubusercontent.com/Cjericho4/ministering-tracker/main/docker-compose.yml

# Start the app
docker compose up -d
```

The app will be available at `http://localhost:3000`

### Docker Run

```bash
docker run -d \
  --name ministering-tracker \
  -p 3000:3000 \
  -v ministering-data:/app/data \
  -e ORIGIN=http://localhost:3000 \
  -e API_KEY=$(openssl rand -hex 32) \
  cjericho4/ministering-tracker:latest
```

### From Source

```bash
git clone https://github.com/Cjericho4/ministering-tracker.git
cd ministering-tracker
npm install
npm run dev
```

## Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_PATH` | SQLite database path | `/app/data/ministering.db` |
| `ORIGIN` | App URL (required for CORS in production) | — |
| `API_KEY` | Key for import API | — |

### Production Setup

For production, set `ORIGIN` to your actual domain:

```yaml
environment:
  - ORIGIN=https://ministering.yourdomain.com
  - API_KEY=your-secure-api-key
```

## Usage

### First Run

1. Open the app and set your password
2. Create companionships with members and families
3. Schedule and track interviews throughout the quarter

### Interview Workflow

1. **Schedule** — Set interview date/time for a companionship
2. **Conduct** — Meet with the companionship
3. **Complete** — Mark as interviewed, update family contact statuses
4. **Follow-up** — Star families needing action items

### Quarter Rollover

At the end of each quarter:

1. Go to **Settings**
2. Click **Roll Over to New Quarter**
3. All companionships are copied, statuses reset
4. Starred families with incomplete actions carry over

## Import API

Bulk import companionships programmatically:

```bash
curl -X POST https://your-domain.com/api/import \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "companionships": [
      {
        "members": ["Elder Smith", "Elder Jones"],
        "families": ["Johnson Family", "Williams Family"]
      }
    ]
  }'
```

### Detailed Format

```json
{
  "companionships": [
    {
      "status": "pending",
      "members": [
        { "name": "Elder Smith", "notes": "EQP" }
      ],
      "families": [
        { "name": "Johnson Family", "contactStatus": "contacted" }
      ]
    }
  ],
  "clearExisting": false
}
```

## Architecture

| Layer | Technology |
|-------|------------|
| Framework | SvelteKit |
| Styling | Tailwind CSS (dark theme) |
| Database | SQLite + Drizzle ORM |
| Auth | bcrypt password hashing |
| Container | Node 22 Alpine |

### Supported Platforms

Docker images are built for:
- `linux/amd64` — Intel/AMD servers, Intel Macs
- `linux/arm64` — Apple Silicon Macs, Raspberry Pi 4+

## Development

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Creating a Release

```bash
# Bump version and create tag
./scripts/release.sh patch  # or minor, major

# Push to trigger Docker build
git push && git push --tags
```

## License

MIT
