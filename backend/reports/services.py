import copy


def apply_aliases(data: dict, aliases: dict) -> dict:
    """Return a deep copy of the report with participant names replaced by aliases.

    Only meta.participants[].name changes: a string replaces the name, None hides it
    as "#<1-based participant index>". Participant ids in sections are untouched.
    """
    out = copy.deepcopy(data)
    for i, p in enumerate(out.get("meta", {}).get("participants", []), start=1):
        if p.get("id") in aliases:
            alias = aliases[p["id"]]
            p["name"] = f"#{i}" if alias is None else alias
    return out
