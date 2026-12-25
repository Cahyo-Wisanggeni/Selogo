FROM node:22-alpine
WORKDIR /app
COPY package.json *.js LISENSI-PIHAK-LAIN.txt ./
COPY web ./web
USER node
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server.js"]
