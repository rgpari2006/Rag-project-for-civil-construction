"""LLM Provider abstraction.
Supports Google Gemini as primary with configurable model name.
Also supports mock provider for testing without API keys.
"""
import os
import logging
from abc import ABC, abstractmethod
from typing import AsyncGenerator, Optional, List, Dict, Any
from app.core.config import settings

logger = logging.getLogger(__name__)


class LLMProvider(ABC):
    @abstractmethod
    async def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        """Generate full text response."""
        pass

    @abstractmethod
    async def generate_stream(self, prompt: str, system_prompt: Optional[str] = None) -> AsyncGenerator[str, None]:
        """Stream generated text chunks."""
        pass


class GeminiLLMProvider(LLMProvider):
    def __init__(self):
        self._client = None
        self._model_name = settings.LLM_MODEL_NAME

    def _init_client(self):
        if self._client is not None:
            return
        api_key = settings.GOOGLE_API_KEY
        if not api_key or api_key == "your_gemini_api_key_here":
            raise ValueError(
                "GOOGLE_API_KEY is not set or using placeholder. Please set a valid key in .env"
            )
        import google.generativeai as genai
        genai.configure(api_key=api_key)
        self._client = genai

    async def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        self._init_client()
        import google.generativeai as genai
        model = genai.GenerativeModel(
            model_name=self._model_name,
            system_instruction=system_prompt if system_prompt else None,
        )
        response = await model.generate_content_async(prompt)
        return response.text

    async def generate_stream(self, prompt: str, system_prompt: Optional[str] = None) -> AsyncGenerator[str, None]:
        self._init_client()
        import google.generativeai as genai
        model = genai.GenerativeModel(
            model_name=self._model_name,
            system_instruction=system_prompt if system_prompt else None,
        )
        response = await model.generate_content_async(prompt, stream=True)
        async for chunk in response:
            if chunk.text:
                yield chunk.text


class MockLLMProvider(LLMProvider):
    """Deterministic mock provider for unit and regression testing."""
    def __init__(self, fixed_response: Optional[str] = None):
        self.fixed_response = fixed_response or (
            "Based on the provided construction document [S1], M20 concrete denotes a nominal characteristic "
            "compressive strength of 20 N/mm² at 28 days curing."
        )

    async def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        return self.fixed_response

    async def generate_stream(self, prompt: str, system_prompt: Optional[str] = None) -> AsyncGenerator[str, None]:
        words = self.fixed_response.split(" ")
        for word in words:
            yield word + " "


def get_llm_provider() -> LLMProvider:
    if settings.LLM_PROVIDER == "mock":
        return MockLLMProvider()
    return GeminiLLMProvider()
