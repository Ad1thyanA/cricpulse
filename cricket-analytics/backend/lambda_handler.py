

import awsgi
from app import app


def handler(event, context):
    """AWS Lambda entry point — proxies to Flask via WSGI."""
    return awsgi.response(app, event, context, base64_content_types={"image/png"})
