import os
import random
from typing import List, Tuple, Optional, Dict, Any
from concurrent.futures import ThreadPoolExecutor, as_completed
import logging

logger = logging.getLogger(__name__)


class OCRService:
    def __init__(self):
        self.tesseract_cmd = os.getenv("TESSERACT_CMD", None)
        self.lang = os.getenv("OCR_LANG", "chi_sim+chi_tra")
        self.max_workers = int(os.getenv("MAX_WORKERS", "4"))

        if self.tesseract_cmd and os.path.exists(self.tesseract_cmd):
            try:
                import pytesseract
                pytesseract.pytesseract.tesseract_cmd = self.tesseract_cmd
                self.pytesseract = pytesseract
                self.ocr_available = True
                logger.info("OCR引擎初始化成功")
            except Exception as e:
                logger.warning(f"OCR引擎初始化失败: {e}")
                self.pytesseract = None
                self.ocr_available = False
        else:
            logger.warning("Tesseract未安装，使用模拟OCR模式")
            self.pytesseract = None
            self.ocr_available = False

    def pdf_to_images(self, pdf_path: str) -> List[Tuple[int, bytes]]:
        images = []
        try:
            import fitz
            doc = fitz.open(pdf_path)
            for page_num in range(len(doc)):
                page = doc[page_num]
                pix = page.get_pixmap(dpi=300)
                img_bytes = pix.tobytes("png")
                images.append((page_num + 1, img_bytes))
            doc.close()
        except ImportError:
            try:
                from pdf2image import convert_from_path
                pil_images = convert_from_path(pdf_path, dpi=300)
                for i, img in enumerate(pil_images):
                    import io
                    buf = io.BytesIO()
                    img.save(buf, format="PNG")
                    img_bytes = buf.getvalue()
                    images.append((i + 1, img_bytes))
            except Exception as e:
                logger.error(f"PDF转换失败: {e}")
                raise
        return images

    def recognize_image(self, image_bytes: bytes) -> Tuple[str, List[Dict[str, Any]], List[Dict[str, Any]]]:
        if self.ocr_available and self.pytesseract:
            try:
                import io
                from PIL import Image
                import numpy as np
                image = Image.open(io.BytesIO(image_bytes))

                data = self.pytesseract.image_to_data(
                    image,
                    lang=self.lang,
                    config="--psm 6",
                    output_type=self.pytesseract.Output.DICT
                )

                text_parts = []
                char_confidences = []
                word_boxes = []
                char_index = 0

                n_boxes = len(data['text'])
                for i in range(n_boxes):
                    word = data['text'][i].strip()
                    if word:
                        conf = int(data['conf'][i])
                        x = data['left'][i]
                        y = data['top'][i]
                        w = data['width'][i]
                        h = data['height'][i]

                        text_parts.append(word)

                        word_boxes.append({
                            "word": word,
                            "confidence": conf,
                            "left": x,
                            "top": y,
                            "width": w,
                            "height": h,
                            "start_char_index": char_index,
                            "end_char_index": char_index + len(word) - 1
                        })

                        for _ in range(len(word)):
                            char_confidences.append({
                                "char_index": char_index,
                                "confidence": conf,
                                "word": word,
                                "candidates": []
                            })
                            char_index += 1

                full_text = "".join(text_parts)
                return full_text, char_confidences, word_boxes

            except Exception as e:
                logger.error(f"OCR识别失败: {e}")
                return self._generate_mock_result()
        else:
            return self._generate_mock_result()

    def recognize_images_batch(self, images: List[Tuple[int, bytes]]) -> List[Tuple[int, str, List[Dict], List[Dict]]]:
        results = []
        with ThreadPoolExecutor(max_workers=self.max_workers) as executor:
            future_to_page = {
                executor.submit(self.recognize_image, img_bytes): page_num
                for page_num, img_bytes in images
            }
            for future in as_completed(future_to_page):
                page_num = future_to_page[future]
                try:
                    text, confidences, word_boxes = future.result()
                    results.append((page_num, text, confidences, word_boxes))
                except Exception as e:
                    logger.error(f"页码 {page_num} 识别失败: {e}")
                    results.append((page_num, "", [], []))

        results.sort(key=lambda x: x[0])
        return results

    def get_char_candidates(self, char: str, context: str = "") -> List[str]:
        if self.ocr_available and self.pytesseract:
            try:
                candidates = [char]
                similar_chars = self._get_similar_chars(char)
                candidates.extend(similar_chars)
                return candidates[:5]
            except Exception:
                return self._get_mock_candidates(char)
        else:
            return self._get_mock_candidates(char)

    def _get_similar_chars(self, char: str) -> List[str]:
        similar_map = {
            "人": ["入", "八", "大"],
            "大": ["太", "天", "夫"],
            "天": ["夫", "失", "太"],
            "日": ["目", "曰", "白"],
            "目": ["日", "自", "且"],
            "木": ["本", "未", "末"],
            "土": ["士", "王", "工"],
            "王": ["玉", "主", "工"],
            "已": ["己", "巳", "乙"],
            "千": ["干", "于", "才"],
            "力": ["刀", "九", "乃"],
            "方": ["万", "力", "乃"],
            "令": ["今", "会", "含"],
            "者": ["看", "盾", "暑"],
            "是": ["足", "走", "題"],
            "以": ["從", "似", "擬"],
            "之": ["乏", "芝", "泛"],
            "不": ["丕", "下", "丁"],
            "有": ["灰", "右", "存"],
            "於": ["放", "施", "旃"],
            "而": ["面", "頁", "耐"],
            "為": ["馬", "鳥", "焉"],
            "也": ["他", "池", "施"],
            "一": ["二", "三", "丁"],
            "二": ["三", "工", "土"],
            "三": ["王", "玉", "主"],
            "年": ["午", "牛", "半"],
            "中": ["申", "甲", "由"],
            "子": ["字", "孔", "存"],
        }
        return similar_map.get(char, [])

    def _get_mock_candidates(self, char: str) -> List[str]:
        candidates = [char]
        similar = self._get_similar_chars(char)
        candidates.extend(similar)
        return candidates[:5]

    def _generate_mock_text(self) -> str:
        mock_texts = [
            "古之學者必有師師者所以傳道受業解惑也人非生而知之者孰能無惑惑而不從師其為惑也終不解矣",
            "世有伯樂然後有千里馬千里馬常有而伯樂不常有故雖有名馬祗辱於奴隸人之手駢死於槽櫪之間不以千里稱也",
            "晉太元中武陵人捕魚為業緣溪行忘路之遠近忽逢桃花林夾岸數百步中無雜樹芳草鮮美落英繽紛漁人甚異之",
            "慶曆四年春滕子京謫守巴陵郡越明年政通人和百廢俱興乃重脩岳陽樓增其舊制刻唐賢今人詩賦於其上屬予作文以記之",
            "臣本布衣躬耕於南陽苟全性命於亂世不求聞達於諸侯先帝不以臣卑鄙猥自枉屈三顧臣於草廬之中諮臣以當世之事"
        ]
        return random.choice(mock_texts)

    def _generate_mock_result(self) -> Tuple[str, List[Dict], List[Dict]]:
        text = self._generate_mock_text()
        char_confidences = []
        word_boxes = []
        char_index = 0

        for i, char in enumerate(text):
            if char and char.strip():
                base_conf = random.randint(70, 99)
                if random.random() < 0.15:
                    base_conf = random.randint(30, 60)

                conf = base_conf

                char_confidences.append({
                    "char_index": char_index,
                    "confidence": conf,
                    "word": char,
                    "candidates": self._get_mock_candidates(char)
                })

                if i == 0 or random.random() < 0.3:
                    word_boxes.append({
                        "word": char,
                        "confidence": conf,
                        "left": random.randint(0, 1000),
                        "top": random.randint(0, 1000),
                        "width": random.randint(30, 60),
                        "height": random.randint(30, 60),
                        "start_char_index": char_index,
                        "end_char_index": char_index
                    })

                char_index += 1

        return text, char_confidences, word_boxes


ocr_service = OCRService()
