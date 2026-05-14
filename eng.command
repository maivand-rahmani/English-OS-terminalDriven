#!/bin/bash
# English OS — double-click to open like an app
# This file must stay inside the english project folder

cd "$(dirname "$0")"
npx tsx src/cli.tsx
