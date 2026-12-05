from rest_framework.negotiation import DefaultContentNegotiation


class IgnoreClientContentNegotiation(DefaultContentNegotiation):
    """Use the first configured renderer regardless of the Accept header."""

    def select_renderer(self, request, renderers, format_suffix=None):
        if format_suffix:
            return super().select_renderer(request, renderers, format_suffix)
        renderer = renderers[0]
        return renderer, renderer.media_type
