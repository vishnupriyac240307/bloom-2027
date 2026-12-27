#!/bin/bash
cd "$(dirname "$0")"
if [ ! -d "node_modules" ]; then
  npm install
fi
if [ ! -d "dist" ]; then
  npm run build
fi
echo "Starting BLOOM 2027 locally at http://localhost:4173 ..."
open "http://localhost:4173"
npx vite preview --port 4173 --strictPort
