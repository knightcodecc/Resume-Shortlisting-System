#!/bin/bash

echo "Starting Resume Shortlisting System Frontend..."
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

# Start the development server
echo ""
echo "Starting Vite development server on http://localhost:3000"
echo ""
npm run dev

