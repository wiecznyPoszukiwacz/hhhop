# Keeps the access log lines of visitors that behave like a browser: those that
# also fetched the stylesheet. Scanners posing as browsers ask for pages and
# for files that do not exist, but not for the stylesheet.
#
# A visitor is an address together with a user agent. The log is read twice:
#
#   awk -f stats-filter.awk pass=1 access.log pass=2 access.log
#
# Pass 1 notes the visitors that fetched the stylesheet, pass 2 prints their lines.

BEGIN { FS = "\"" }

{
    split($1, head, " ")
    split($2, request, " ")
    visitor = head[1] SUBSEP $6
}

pass == 1 {
    if (request[2] ~ /^\/site\.css(\?|$)/) browsers[visitor] = 1
    next
}

visitor in browsers
