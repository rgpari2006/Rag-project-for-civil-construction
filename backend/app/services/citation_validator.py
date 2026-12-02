"""Citation validation service.
Strict code-based verification:
1. Parses citation IDs [S1], [S2] etc. from LLM output.
2. Drops/flags any citation ID not in the supplied context.
3. Checks that responses using context are not completely uncited.
4. Returns validated structured citation objects.
"""
import re
from typing import List, Dict, Any, Tuple
from app.schemas.chat import CitationSource


def parse_and_validate_citations(
    llm_output: str,
    context_chunks: List[Dict[str, Any]],
) -> Tuple[str, List[CitationSource], bool]:
    """
    Validates citation IDs used in LLM output against supplied context_chunks.

    Returns:
    - cleaned_output: Output text with invalid citations stripped & uncited warnings if needed
    - valid_citations: List of structured CitationSource objects
    - has_invalid_citations: True if hallucinated citations were detected
    """
    valid_source_map = {}
    for i, chunk in enumerate(context_chunks):
        source_id = f"S{i+1}"
        valid_source_map[source_id] = chunk

    pattern = r'\[(S\d+(?:\s*,\s*S\d+)*)\]'
    found_matches = re.findall(pattern, llm_output)

    used_source_ids = set()
    invalid_ids = set()

    for match in found_matches:
        parts = [p.strip() for p in match.split(',')]
        for p in parts:
            if p in valid_source_map:
                used_source_ids.add(p)
            else:
                invalid_ids.add(p)

    has_invalid = len(invalid_ids) > 0

    cleaned_output = llm_output
    for inv_id in invalid_ids:
        cleaned_output = re.sub(rf'\[\s*{inv_id}\s*\]', '', cleaned_output)
        cleaned_output = re.sub(rf',\s*{inv_id}\b', '', cleaned_output)
        cleaned_output = re.sub(rf'\b{inv_id}\s*,\s*', '', cleaned_output)
    cleaned_output = re.sub(r'\[\s*\]', '', cleaned_output).strip()

    # Minimum support check: if context was provided and the answer is completely uncited,
    # flag it clearly rather than silently pretending the response is cited.
    if context_chunks and not used_source_ids:
        cleaned_output += (
            "\n\n> **Citation Verification Notice:** No explicit `[S#]` citation tags were "
            "detected in this response. Verify claims directly against the retrieved sources below."
        )

    citations: List[CitationSource] = []
    sorted_ids = sorted(list(used_source_ids), key=lambda x: int(x[1:]) if x[1:].isdigit() else 999)

    for sid in sorted_ids:
        chunk = valid_source_map[sid]
        meta = chunk.get("metadata", {})

        is_demo = chunk.get("is_demo", False)
        if isinstance(is_demo, str):
            is_demo = is_demo.lower() == "true"

        page = chunk.get("page_number")
        if page is None and "page_number" in meta:
            page = meta.get("page_number")
        try:
            page = int(page) if page and int(page) > 0 else None
        except (ValueError, TypeError):
            page = None

        citations.append(
            CitationSource(
                source_id=sid,
                title=chunk.get("document_name") or meta.get("document_name") or "Indexed Document",
                page=page,
                section=chunk.get("section") or meta.get("section") or None,
                category=chunk.get("category") or meta.get("category") or "Technical Document",
                authority=chunk.get("issuing_authority") or meta.get("issuing_authority") or None,
                superseded_status=chunk.get("superseded_status") or meta.get("superseded_status") or "unknown",
                excerpt=chunk.get("content", "")[:350].strip() + ("..." if len(chunk.get("content", "")) > 350 else ""),
                chunk_id=chunk.get("chunk_id") or chunk.get("id") or "",
                is_demo=is_demo,
                score=chunk.get("score", 0.0),
            )
        )

    return cleaned_output, citations, has_invalid
