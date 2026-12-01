/**
 * Bundled Python worker source for local Qwen3-ASR + Qwen3-TTS execution.
 * Materialized to `<stateRoot>/speech-runtime/speech_worker.py` so both dev
 * and bundled Electron builds always locate the exact same worker script.
 */
export const SPEECH_WORKER_SCRIPT = String.raw`#!/usr/bin/env python3
"""Unified local Qwen3-ASR + Qwen3-TTS worker for Cutroom."""

from __future__ import annotations

import argparse
import importlib.util
import json
import re
import sys
import wave
from pathlib import Path
from typing import Any


def emit_progress(percent: int, message: str) -> None:
    payload = {
        "type": "progress",
        "percent": max(0, min(100, int(percent))),
        "message": message,
    }
    sys.stderr.write(json.dumps(payload, ensure_ascii=False) + "\n")
    sys.stderr.flush()


def has_module(name: str) -> bool:
    return importlib.util.find_spec(name) is not None


def wav_duration_seconds(path: str) -> float:
    try:
        with wave.open(path, "rb") as wf:
            frames = wf.getnframes()
            rate = wf.getframerate() or 16000
            return round(frames / float(rate), 3)
    except Exception:
        return 0.0


def map_language_name(code: str) -> str | None:
    if code == "zh":
        return "Chinese"
    if code == "en":
        return "English"
    return None


def split_sentences_with_timing(
    text: str, total_duration: float
) -> list[dict[str, Any]]:
    cleaned = text.strip()
    if not cleaned:
        return []
    parts = [
        piece.strip()
        for piece in re.split(r"(?<=[。！？!?\.])\s+|\n+", cleaned)
        if piece.strip()
    ]
    if not parts:
        parts = [cleaned]
    duration = max(total_duration, 0.5)
    total_chars = sum(max(1, len(p)) for p in parts)
    cursor = 0.0
    segments: list[dict[str, Any]] = []
    for index, piece in enumerate(parts):
        share = (max(1, len(piece)) / total_chars) * duration
        end = duration if index == len(parts) - 1 else min(duration, cursor + share)
        segments.append(
            {
                "start": round(cursor, 3),
                "end": round(max(cursor + 0.05, end), 3),
                "text": piece,
            }
        )
        cursor = end
    return segments


def group_tokens_to_segments(
    tokens: list[dict[str, Any]], fallback_text: str, total_duration: float
) -> list[dict[str, Any]]:
    if not tokens:
        return split_sentences_with_timing(fallback_text, total_duration)
    segments: list[dict[str, Any]] = []
    buf: list[dict[str, Any]] = []
    punct = set("。！？!?.；;")
    for token in tokens:
        if buf and (token["start"] - buf[-1]["end"] >= 0.75 or len(buf) >= 22):
            text = "".join(t["text"] for t in buf).strip()
            if text:
                segments.append(
                    {"start": buf[0]["start"], "end": buf[-1]["end"], "text": text}
                )
            buf = []
        buf.append(token)
        if token["text"] and token["text"][-1] in punct:
            text = "".join(t["text"] for t in buf).strip()
            if text:
                segments.append(
                    {"start": buf[0]["start"], "end": buf[-1]["end"], "text": text}
                )
            buf = []
    if buf:
        text = "".join(t["text"] for t in buf).strip()
        if text:
            segments.append(
                {"start": buf[0]["start"], "end": buf[-1]["end"], "text": text}
            )
    return segments or split_sentences_with_timing(fallback_text, total_duration)


def extract_segments_and_tokens(
    raw: Any, total_duration: float
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    segments: list[dict[str, Any]] = []
    tokens: list[dict[str, Any]] = []
    text = ""

    if isinstance(raw, str):
        text = raw
    elif isinstance(raw, dict):
        text = str(raw.get("text") or "")
        raw_segments = raw.get("segments") or []
        for item in raw_segments:
            if isinstance(item, dict) and item.get("text"):
                start = float(item.get("start", 0.0))
                end = float(item.get("end", start))
                segments.append(
                    {
                        "start": round(max(0.0, start), 3),
                        "end": round(max(start, end), 3),
                        "text": str(item["text"]).strip(),
                    }
                )
                for word in item.get("words") or []:
                    if isinstance(word, dict) and (
                        word.get("word") or word.get("text")
                    ):
                        w_start = float(word.get("start", start))
                        w_end = float(word.get("end", w_start))
                        tokens.append(
                            {
                                "start": round(max(0.0, w_start), 3),
                                "end": round(max(w_start, w_end), 3),
                                "text": str(word.get("word") or word.get("text")),
                            }
                        )
    else:
        text = str(getattr(raw, "text", "") or "")
        raw_segments = getattr(raw, "segments", None) or []
        for item in raw_segments:
            s_text = str(
                item.get("text")
                if isinstance(item, dict)
                else getattr(item, "text", "")
            ).strip()
            if not s_text:
                continue
            start = float(
                item.get("start", 0.0)
                if isinstance(item, dict)
                else getattr(item, "start", 0.0)
            )
            end = float(
                item.get("end", start)
                if isinstance(item, dict)
                else getattr(item, "end", start)
            )
            segments.append(
                {
                    "start": round(max(0.0, start), 3),
                    "end": round(max(start, end), 3),
                    "text": s_text,
                }
            )
            words = (
                item.get("words")
                if isinstance(item, dict)
                else getattr(item, "words", None)
            ) or []
            for word in words:
                w_text = str(
                    word.get("word") or word.get("text")
                    if isinstance(word, dict)
                    else getattr(word, "word", None)
                    or getattr(word, "text", "")
                )
                if not w_text:
                    continue
                w_start = float(
                    word.get("start", start)
                    if isinstance(word, dict)
                    else getattr(word, "start", start)
                )
                w_end = float(
                    word.get("end", w_start)
                    if isinstance(word, dict)
                    else getattr(word, "end", w_start)
                )
                tokens.append(
                    {
                        "start": round(max(0.0, w_start), 3),
                        "end": round(max(w_start, w_end), 3),
                        "text": w_text,
                    }
                )

    if not segments:
        segments = group_tokens_to_segments(tokens, text, total_duration)
    return segments, tokens


def run_check(backend: str) -> dict[str, Any]:
    if backend == "mlx":
        installed = has_module("mlx_audio")
    else:
        installed = has_module("qwen_asr") or has_module("qwen_tts")
    return {
        "ok": True,
        "backend": backend,
        "installed": installed,
        "mlxAudio": has_module("mlx_audio"),
        "qwenAsr": has_module("qwen_asr"),
        "qwenTts": has_module("qwen_tts"),
        "huggingfaceHub": has_module("huggingface_hub"),
    }


def run_download(repos: list[str]) -> dict[str, Any]:
    from huggingface_hub import snapshot_download  # type: ignore

    downloaded: list[str] = []
    total = max(1, len(repos))
    for index, repo in enumerate(repos):
        base_pct = int((index / total) * 100)
        emit_progress(base_pct, f"正在下载模型 {repo} ({index + 1}/{total})…")
        local_path = snapshot_download(repo_id=repo)
        downloaded.append(str(local_path))
        emit_progress(
            int(((index + 1) / total) * 100),
            f"已完成下载 {repo}",
        )
    return {"ok": True, "paths": downloaded}


def run_asr(
    backend: str,
    model_id: str,
    aligner_id: str | None,
    wav_path: str,
    language: str,
) -> dict[str, Any]:
    total_duration = wav_duration_seconds(wav_path)
    lang_name = map_language_name(language)
    emit_progress(15, f"正在加载本地 ASR 模型 {model_id}…")

    if backend == "mlx":
        from mlx_audio.stt.utils import load_model  # type: ignore

        model = load_model(model_id)
        emit_progress(45, "正在进行 Apple MLX 语音识别…")
        kwargs: dict[str, Any] = {}
        if lang_name:
            kwargs["language"] = lang_name
        result = model.generate(wav_path, **kwargs)
        segments, tokens = extract_segments_and_tokens(result, total_duration)

        full_text = " ".join(s["text"] for s in segments).strip()
        if aligner_id and full_text and not tokens:
            try:
                emit_progress(75, "正在进行字词级时间戳对齐…")
                aligner = load_model(aligner_id)
                aligned = aligner.generate(
                    wav_path,
                    text=full_text,
                    language=lang_name or "Chinese",
                )
                aligned_segments, aligned_tokens = extract_segments_and_tokens(
                    aligned, total_duration
                )
                if aligned_tokens:
                    tokens = aligned_tokens
                    segments = group_tokens_to_segments(
                        aligned_tokens, full_text, total_duration
                    )
                elif aligned_segments:
                    segments = aligned_segments
            except Exception:
                pass
        emit_progress(95, "本地语音转写完成")
        return {"ok": True, "segments": segments, "tokens": tokens}

    import torch  # type: ignore
    from qwen_asr import Qwen3ASRModel  # type: ignore

    device = "cuda:0" if torch.cuda.is_available() else "cpu"
    dtype = torch.bfloat16 if device.startswith("cuda") else torch.float32
    load_kwargs: dict[str, Any] = {
        "dtype": dtype,
        "device_map": device,
    }
    if aligner_id:
        load_kwargs["forced_aligner"] = aligner_id
        load_kwargs["forced_aligner_kwargs"] = {
            "dtype": dtype,
            "device_map": device,
        }
    model = Qwen3ASRModel.from_pretrained(model_id, **load_kwargs)
    emit_progress(50, "正在进行本地 Qwen3-ASR 语音识别…")
    outputs = model.transcribe(
        audio=wav_path,
        language=lang_name,
        return_time_stamps=bool(aligner_id),
    )
    first = outputs[0] if isinstance(outputs, list) and outputs else outputs
    text = str(getattr(first, "text", "") or "")
    tokens: list[dict[str, Any]] = []
    time_stamps = getattr(first, "time_stamps", None) or []
    for item in time_stamps:
        w_text = str(getattr(item, "text", "") or "")
        if not w_text:
            continue
        start = float(getattr(item, "start_time", 0.0))
        end = float(getattr(item, "end_time", start))
        tokens.append(
            {
                "start": round(max(0.0, start), 3),
                "end": round(max(start, end), 3),
                "text": w_text,
            }
        )
    segments = group_tokens_to_segments(tokens, text, total_duration)
    emit_progress(95, "本地语音转写完成")
    return {"ok": True, "segments": segments, "tokens": tokens}


def write_wav_array(output_path: str, audio: Any, sample_rate: int) -> None:
    try:
        import soundfile as sf  # type: ignore

        sf.write(output_path, audio, sample_rate)
        return
    except Exception:
        pass
    import numpy as np  # type: ignore

    arr = np.asarray(audio, dtype=np.float32)
    if arr.ndim > 1:
        arr = arr.reshape(-1)
    pcm = np.clip(arr, -1.0, 1.0)
    pcm16 = (pcm * 32767.0).astype(np.int16)
    with wave.open(output_path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(int(sample_rate))
        wf.writeframes(pcm16.tobytes())


def run_tts(
    backend: str,
    model_id: str,
    text: str,
    voice: str,
    language: str,
    instruct: str,
    output_wav: str,
) -> dict[str, Any]:
    emit_progress(15, f"正在加载本地 TTS 模型 {model_id}…")
    lang_name = map_language_name(language) or "Chinese"
    speaker = voice or "Vivian"
    Path(output_wav).parent.mkdir(parents=True, exist_ok=True)

    if backend == "mlx":
        from mlx_audio.tts.utils import load_model  # type: ignore
        import numpy as np  # type: ignore

        model = load_model(model_id)
        emit_progress(50, "正在进行 Apple MLX 本地语音合成…")
        chunks: list[Any] = []
        sample_rate = int(getattr(model, "sample_rate", 24000) or 24000)
        gen_kwargs: dict[str, Any] = {
            "text": text,
            "voice": speaker,
            "lang_code": language if language != "auto" else "zh",
        }
        if instruct:
            gen_kwargs["instruct"] = instruct
        for item in model.generate(**gen_kwargs):
            audio = getattr(item, "audio", None)
            if audio is not None:
                chunks.append(np.asarray(audio, dtype=np.float32).reshape(-1))
            sr = getattr(item, "sample_rate", None)
            if sr:
                sample_rate = int(sr)
        if not chunks:
            raise RuntimeError("模型未输出有效音频数据")
        merged = np.concatenate(chunks) if len(chunks) > 1 else chunks[0]
        write_wav_array(output_wav, merged, sample_rate)
        emit_progress(95, "本地语音合成完成")
        return {
            "ok": True,
            "path": output_wav,
            "sampleRate": sample_rate,
            "duration": wav_duration_seconds(output_wav),
        }

    import torch  # type: ignore
    from qwen_tts import Qwen3TTSModel  # type: ignore

    device = "cuda:0" if torch.cuda.is_available() else "cpu"
    dtype = torch.bfloat16 if device.startswith("cuda") else torch.float32
    model = Qwen3TTSModel.from_pretrained(
        model_id,
        device_map=device,
        dtype=dtype,
    )
    emit_progress(50, "正在进行本地 Qwen3-TTS 语音合成…")
    wavs, sr = model.generate_custom_voice(
        text=text,
        language=lang_name,
        speaker=speaker,
        instruct=instruct or "",
    )
    write_wav_array(output_wav, wavs[0], int(sr))
    emit_progress(95, "本地语音合成完成")
    return {
        "ok": True,
        "path": output_wav,
        "sampleRate": int(sr),
        "duration": wav_duration_seconds(output_wav),
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--task", required=True, choices=["check", "download", "asr", "tts"]
    )
    parser.add_argument("--backend", default="mlx", choices=["mlx", "pytorch"])
    parser.add_argument("--model", default="")
    parser.add_argument("--aligner", default="")
    parser.add_argument("--repo", action="append", default=[])
    parser.add_argument("--wav", default="")
    parser.add_argument("--output", default="")
    parser.add_argument("--text", default="")
    parser.add_argument("--voice", default="Vivian")
    parser.add_argument("--language", default="zh")
    parser.add_argument("--instruct", default="")
    args = parser.parse_args()

    try:
        if args.task == "check":
            out = run_check(args.backend)
        elif args.task == "download":
            out = run_download(args.repo)
        elif args.task == "asr":
            out = run_asr(
                args.backend,
                args.model,
                args.aligner or None,
                args.wav,
                args.language,
            )
        else:
            out = run_tts(
                args.backend,
                args.model,
                args.text,
                args.voice,
                args.language,
                args.instruct,
                args.output,
            )
        sys.stdout.write(json.dumps(out, ensure_ascii=False) + "\n")
        sys.stdout.flush()
        return 0
    except Exception as exc:
        sys.stderr.write(f"ERROR: {exc}\n")
        sys.stderr.flush()
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
`
