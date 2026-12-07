#!/bin/sh
# Prints the visit statistics of the site as one self-contained HTML page, made by
# GoAccess from the access logs that nginx keeps on the `logs` volume.
#
#   ./stats.sh > report.html          visits from browsers
#   ./stats.sh --all > report.html    every request, scanners and crawlers included
#
# Most requests to a public site come from scanners that pose as browsers. By
# default the report therefore counts only the visitors that stats-filter.awk
# lets through and leaves out the crawlers GoAccess knows.
#
# Further arguments are passed on to GoAccess after the options below.
set -eu

DIRECTORY=$(cd "$(dirname "$0")" && pwd)
# The `logs` volume of compose.yaml under the name Compose gives it: <project>_<volume>.
VOLUME=hhhop-site_logs
# Pinned, so that every report is made by a known version.
IMAGE=allinurl/goaccess:1.9.4

ALL=0
CRAWLERS=--ignore-crawlers
TITLE='hhhop.dev visits'
if [ "${1:-}" = "--all" ]; then
    ALL=1
    CRAWLERS=
    TITLE='hhhop.dev requests, scanners and crawlers included'
    shift
fi

# Without this check `docker run` would create a missing volume, empty and under
# the name the deployment expects to create itself.
if ! docker volume inspect "$VOLUME" > /dev/null 2>&1; then
    echo "stats.sh: there is no volume $VOLUME; deploy the site first" >&2
    exit 1
fi

# Runs in the container: picks the log lines and hands them to GoAccess on its
# standard input. $CRAWLERS is left unquoted on purpose: empty, it adds no argument.
INNER=$(cat <<'INNER_END'
set -eu
if ! ls /logs/access-*.log > /dev/null 2>&1; then
    echo "stats.sh: there are no access logs on the volume yet" >&2
    exit 1
fi
if [ "$ALL" = 1 ]; then
    cat /logs/access-*.log
else
    awk -f /stats-filter.awk pass=1 /logs/access-*.log pass=2 /logs/access-*.log
fi | goaccess - --log-format=COMBINED $CRAWLERS --anonymize-ip --no-global-config --no-progress --html-report-title="$TITLE" --output=html "$@"
INNER_END
)

# The visitors' addresses are anonymized in the report. The container has no
# network and reads the logs and the filter from read-only mounts.
exec docker run --rm --network none \
    --env ALL="$ALL" --env CRAWLERS="$CRAWLERS" --env TITLE="$TITLE" \
    --volume "$VOLUME:/logs:ro" --volume "$DIRECTORY/stats-filter.awk:/stats-filter.awk:ro" \
    --entrypoint /bin/sh "$IMAGE" -c "$INNER" goaccess "$@"
