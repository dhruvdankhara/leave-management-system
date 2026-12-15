import json
from http import HTTPStatus
from accounts.utils import APIResponse


class ParseBodyToJson:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if not request.body:
            return self.get_response(request)

        try:
            data = json.loads(request.body)
            request.parsed_body = data
        except json.JSONDecodeError:
            return APIResponse.error(HTTPStatus.BAD_REQUEST,  "Invalid JSON")
        return self.get_response(request)
