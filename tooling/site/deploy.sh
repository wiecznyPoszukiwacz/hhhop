#!/bin/sh
# Deploys the site on this host: updates the checkout, rebuilds the image and
# replaces the running container.
set -eu

# Wrapped in a function so the shell parses the whole script before `git pull`
# has a chance to replace this file mid-run.
main() {
    cd "$(dirname "$0")"

    git pull --ff-only
    docker compose up --detach --build --remove-orphans

    # A rebuild leaves the previous image untagged; remove only this site's leftovers.
    docker image prune --force --filter "label=org.opencontainers.image.title=hhhop-site"
}

main "$@"
