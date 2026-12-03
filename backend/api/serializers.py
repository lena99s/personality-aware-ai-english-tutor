from rest_framework import serializers


class HealthResponseSerializer(serializers.Serializer):
    status = serializers.CharField()


class FeedbackRequestSerializer(serializers.Serializer):
    question = serializers.CharField(required=False, allow_blank=True)
    transcript = serializers.CharField()


class FeedbackResponseSerializer(serializers.Serializer):
    feedback = serializers.CharField()


class TranscribeRequestSerializer(serializers.Serializer):
    audio = serializers.FileField()


class WordSerializer(serializers.Serializer):
    word = serializers.CharField()
    start = serializers.FloatField()
    end = serializers.FloatField()


class TranscribeResponseSerializer(serializers.Serializer):
    text = serializers.CharField()
    words = WordSerializer(many=True)

class FollowupRequestSerializer(serializers.Serializer):
    question = serializers.CharField(required=False, allow_blank=True)
    answer = serializers.CharField()


class FollowupResponseSerializer(serializers.Serializer):
    question = serializers.CharField()