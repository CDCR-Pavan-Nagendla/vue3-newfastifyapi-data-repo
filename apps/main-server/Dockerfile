ARG APP_NAME
ARG APP_DIR
ARG SOURCE_DIR=/source
ARG PACKAGES_ARCHIVE=/tmp/packages.tar
ARG WORK_DIR=/workspace
ARG DEPLOY_DIR=deploy

FROM node:lts-bullseye as base
ARG WORK_DIR
# TODO
RUN npm config set strict-ssl false
RUN npm install -g pnpm
RUN pnpm config set strict-ssl false
RUN mkdir $WORK_DIR

FROM node:lts-bullseye as source
ARG SOURCE_DIR
ARG PACKAGES_ARCHIVE
WORKDIR $SOURCE_DIR
COPY . .
RUN find ./packages -mindepth 2 -maxdepth 3 -name node_modules -prune -false -o -name "package.json" | \
    tar -cf $PACKAGES_ARCHIVE -T -

FROM base as builder
ARG APP_NAME
ARG APP_DIR
ARG SOURCE_DIR
ARG PACKAGES_ARCHIVE
ARG WORK_DIR
ARG DEPLOY_DIR
WORKDIR $WORK_DIR
RUN mkdir -p $APP_DIR
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY $APP_DIR/package.json ./$APP_DIR
COPY --from=source $PACKAGES_ARCHIVE $PACKAGES_ARCHIVE
RUN tar -xvf $PACKAGES_ARCHIVE
ENV SKIP_PI=1
RUN pnpm install --frozen-lockfile
COPY --from=source $SOURCE_DIR .
ENV NODE_ENV=production
RUN pnpm build
RUN pnpm --filter $APP_NAME deploy --prod --no-optional $DEPLOY_DIR

FROM harbor.mt-ss.cdcr.ca.gov/base-images/node-oracle:lts-bullseye-slim-19
ARG WORK_DIR
ARG DEPLOY_DIR
WORKDIR /app
COPY --from=builder $WORK_DIR/$DEPLOY_DIR ./
EXPOSE 8080
CMD npm run start