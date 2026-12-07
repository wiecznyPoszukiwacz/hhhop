# The build context is the repository root, not this directory: the generator
# reads ONBOARDING.md from there. Dockerfile.dockerignore keeps the context down
# to ONBOARDING.md and tooling/site/.

# Build stage: installs the toolchain, runs the tests and builds the site into dist/site/.
FROM node:24-alpine AS build
WORKDIR /repo/tooling/site
COPY tooling/site/package.json tooling/site/package-lock.json ./
RUN npm ci
COPY ONBOARDING.md /repo/ONBOARDING.md
COPY tooling/site ./
RUN npm test && npm run build

# Runtime stage: unprivileged nginx (uid 101, port 8080) holding nothing but the built site.
FROM nginxinc/nginx-unprivileged:stable-alpine
# deploy.sh uses this label to find and remove superseded images of this site.
LABEL org.opencontainers.image.title="hhhop-site"
# The access logs go to a volume mounted here (compose.yaml). A new volume takes
# over the ownership of this directory, so it must belong to the nginx user.
USER root
RUN install -d -o nginx -g nginx /var/log/nginx/site
USER nginx
COPY tooling/site/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/tooling/site/dist/site /srv/site
EXPOSE 8080
