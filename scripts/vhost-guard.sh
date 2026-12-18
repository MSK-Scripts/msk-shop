#!/bin/bash
# =============================================================================
# vhost-guard.sh: sourced by the vhost scripts, not run on its own.
#
# The names these scripts receive come from a form. Every name this server
# already serves passes the DNS check in front of them, so DNS says nothing
# about who a name belongs to. Until 18.12.2026 vhost-create.sh overwrote
# whatever /etc/apache2/sites-available/<name>.conf it found, which took a
# hosted bot's dashboard offline and could have hit any other site here.
#
# A config counts as our own when it contains the error log line the calling
# script writes into it. Exit code 30 = the name belongs to another site.
#
# Names are compared literally. A wildcard alias (ServerAlias *.example.com) does
# not reserve the names below it: a catch-all like the one this server once had
# would otherwise block every customer domain.
# =============================================================================

# vhost_is_foreign APACHE_DIR HOST MARKER
# True when a config file for HOST exists that does not contain MARKER.
vhost_is_foreign() {
    local file="$1/sites-available/$2.conf"
    [[ -e "$file" ]] || file="$1/sites-enabled/$2.conf"
    [[ -e "$file" ]] && ! grep -qF -- "$3" "$file"
}

# assert_vhost_free APACHE_DIR HOST MARKER
# Exits 30 unless HOST is unused, or used only by the caller's own config.
assert_vhost_free() {
    local dir="$1" host="${2,,}" marker="$3" file status

    if vhost_is_foreign "$dir" "$host" "$marker"; then
        echo "ERROR: $host.conf belongs to another site, refusing to touch it" >&2
        exit 30
    fi

    for file in "$dir"/sites-enabled/*; do
        # Skips folders, dangling symlinks and the unexpanded pattern of an empty folder.
        [[ -f "$file" && -r "$file" && "${file##*/}" != "$host.conf" ]] || continue
        status=0
        awk -v host="$host" -v quote="'" '
            function check(text,    word, count, i, name) {
                count = split(text, word)
                if (tolower(word[1]) != "servername" && tolower(word[1]) != "serveralias") return
                for (i = 2; i <= count; i++) {
                    name = tolower(word[i])
                    gsub(/"/, "", name)
                    gsub(quote, "", name)
                    sub(/^[a-z]+:\/\//, "", name)
                    sub(/:[0-9]+$/, "", name)
                    if (name == host) found = 1
                }
            }
            # Like Apache: a backslash at the end of a line joins the next one.
            { sub(/\r$/, ""); line = line $0 }
            line ~ /\\$/ { sub(/\\$/, "", line); next }
            { check(line); line = "" }
            END { check(line); exit !found }' "$file" || status=$?
        # 1 is the only answer that means "not in here". If awk itself fails, the
        # name counts as taken.
        if (( status != 1 )); then
            echo "ERROR: $host is already served by ${file##*/} (check returned $status)" >&2
            exit 30
        fi
    done
}
