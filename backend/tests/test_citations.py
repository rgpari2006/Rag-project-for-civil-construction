"""Unit tests for code-based Citation Validator.
Non-negotiable rule:
- Rejects and cleans hallucinated / invented source IDs.
- Validates source IDs exist in supplied context.
- Generates structured citations with authority, page, and demo status.
"""
from app.services.citation_validator import parse_and_validate_citations


def test_valid_citations_parsing():
    context = [
        {
            "chunk_id": "c1",
            "document_name": "IS 456 : 2000 Plain and Reinforced Concrete",
            "page_number": 15,
            "section": "Clause 6.1 Characteristic Strength",
            "category": "BIS/IS Standards",
            "issuing_authority": "BIS",
            "superseded_status": "current",
            "content": "M20 concrete specifies characteristic compressive strength of 20 N/mm2 at 28 days.",
            "is_demo": False,
        },
        {
            "chunk_id": "c2",
            "document_name": "TN Combined Development & Building Rules 2019",
            "page_number": 42,
            "section": "Rule 35 Setbacks",
            "category": "TN Government Documents",
            "issuing_authority": "Government of Tamil Nadu",
            "superseded_status": "current",
            "content": "Front setback for non-high rise residential buildings up to 9m height shall be minimum 1.5m.",
            "is_demo": False,
        }
    ]

    llm_output = "According to [S1], M20 concrete has 20 N/mm2 strength. In Tamil Nadu, [S2] governs front setbacks."
    cleaned, citations, has_invalid = parse_and_validate_citations(llm_output, context)

    assert not has_invalid
    assert len(citations) == 2
    assert citations[0].source_id == "S1"
    assert citations[0].title == "IS 456 : 2000 Plain and Reinforced Concrete"
    assert citations[0].page == 15
    assert citations[1].source_id == "S2"
    assert citations[1].title == "TN Combined Development & Building Rules 2019"


def test_hallucinated_citation_dropped():
    # Only 1 chunk in context [S1]
    context = [
        {
            "chunk_id": "c1",
            "document_name": "IS 456 : 2000",
            "page_number": 20,
            "section": "Clause 8.2",
            "content": "Minimum cement content for moderate exposure is 300 kg/m3.",
            "is_demo": False,
        }
    ]

    # LLM hallucinates [S2] and [S99]
    hallucinated_output = "Cement requirement is 300 kg/m3 [S1], and aggregate ratio is 2.5 per [S2] and [S99]."
    cleaned, citations, has_invalid = parse_and_validate_citations(hallucinated_output, context)

    assert has_invalid is True
    assert len(citations) == 1
    assert citations[0].source_id == "S1"
    # S2 and S99 must be stripped from cleaned text
    assert "[S2]" not in cleaned
    assert "[S99]" not in cleaned
    assert "[S1]" in cleaned


def test_demo_badge_marked_correctly():
    context = [
        {
            "chunk_id": "c_demo",
            "document_name": "Demo Construction Notes",
            "page_number": 1,
            "section": "General",
            "content": "General guidance on site work.",
            "is_demo": True,
        }
    ]

    text = "General guidance is available [S1]."
    _, citations, _ = parse_and_validate_citations(text, context)
    assert len(citations) == 1
    assert citations[0].is_demo is True
