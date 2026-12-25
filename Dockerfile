FROM node:22-alpine
WORKDIR /app
COPY package.json *.js *.css *.html manifest.json *.png *.webp *.jpg *.woff2 LISENSI-PIHAK-LAIN.txt ./
USER node
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server.js"]
