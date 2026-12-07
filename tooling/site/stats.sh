#!/bin/sh
# Prints the visit statistics of the site as one self-contained HTML page, made by
# GoAccess from the access logs that nginx keeps on the `logs` volume.
#
#   ./stats.sh > report.html
#
# Arguments are passed on to GoAccess after the options below.
set -eu

# The `logs` volume of compose.yaml under the name Compose gives it: <project>_<volume>.
VOLUME=hhhop-site_logs
# Pinned, so that every report is made by a known version.
IMAGE=allinurl/goaccess:1.9.4

# Without this check `docker run` would create a missing volume, empty and under
# the name the deployment expects to create itself.
if ! docker volume inspect "$VOLUME" > /dev/null 2>&1; then
    echo "stats.sh: there is no volume $VOLUME; deploy the site first" >&2
    exit 1
fi

# Known crawlers are left out and the visitors' addresses are anonymized in the
# report. The container has no network and reads the logs from a read-only mount.
exec docker run --rm --network none --volume "$VOLUME:/logs:ro" --entrypoint /bin/sh "$IMAGE" -c \
    'exec goaccess /logs/access-*.log --log-format=COMBINED --ignore-crawlers --anonymize-ip --no-global-config --no-progress --html-report-title="hhhop.dev visits" --output=html "$@"' \
    goaccess "$@"
