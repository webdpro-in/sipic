FROM node:22-trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg python3-venv tesseract-ocr tesseract-ocr-hin hunspell hunspell-en-us hunspell-en-gb poppler-utils zip tini iptables ca-certificates curl \
  fonts-liberation fonts-noto-core fonts-noto-color-emoji libnss3 libdbus-1-3 libatk1.0-0 libatk-bridge2.0-0 libgbm1 libasound2 libxrandr2 libxkbcommon0 libxfixes3 libxcomposite1 libxdamage1 libpango-1.0-0 libcairo2 libcups2 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund && npm cache clean --force
COPY installation/requirements.txt installation/models.json installation/fetch.ts installation/
RUN python3 -m venv .venv && .venv/bin/pip install -q --no-cache-dir -r installation/requirements.txt
COPY app/config.ts app/
RUN node installation/fetch.ts
COPY . .
RUN mkdir -p cache config && chmod +x cloud/start.sh video-analysis/vision_linux.py && node -e "import('/app/renderer/pipeline.ts').then(async p=>{await p.getBundle(console.log);process.exit(0)})" && chown -R node:node cache config node_modules/.remotion
ENV NODE_ENV=production SIPIC_CLOUD=1 SIPIC_DATA=/data PORT=8080
EXPOSE 8080
ENTRYPOINT ["tini", "--", "/app/cloud/start.sh"]
CMD ["node", "--disable-warning=ExperimentalWarning", "cloud/server.ts"]
