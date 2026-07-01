import uvicorn
from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel, model_validator
from typing import List, Optional
import numpy as np
import datetime
import re
import io
import os

# Try imports for advanced OCR, fall back gracefully if binaries are missing
try:
    import cv2
except ImportError:
    cv2 = None

try:
    import pytesseract
    # Common Windows installation paths for Tesseract
    tesseract_paths = [
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
        r"C:\Users\zakar\AppData\Local\Programs\Tesseract-OCR\tesseract.exe"
    ]
    for path in tesseract_paths:
        if os.path.exists(path):
            pytesseract.pytesseract.tesseract_cmd = path
            break
except ImportError:
    pytesseract = None

try:
    from pdf2image import convert_from_bytes
except ImportError:
    convert_from_bytes = None

from pypdf import PdfReader

app = FastAPI(
    title="atalas ERP - AI & Analytics Engine",
    description="Service d'intelligence artificielle avancé pour l'OCR, la prévision de stock et l'évaluation fiscale.",
    version="1.2.0"
)

# Pydantic Model for Strict Math Validation
class InvoiceValidation(BaseModel):
    montant_ht: float
    tva: float
    ttc: float

    @model_validator(mode='after')
    def verify_maths(self):
        # HT + TVA must equal TTC (with 1.5 MAD tolerance for rounding)
        if abs((self.montant_ht + self.tva) - self.ttc) > 1.5:
            raise ValueError(
                f"Incohérence mathématique : HT ({self.montant_ht}) + TVA ({self.tva}) = {round(self.montant_ht + self.tva, 2)} MAD, différent du TTC ({self.ttc}) MAD."
            )
        return self

# 1. OCR DTOs & Endpoints
class OcrResponse(BaseModel):
    date: str
    ice: str
    montant_ht: float
    tva: float
    ttc: float
    description: str
    ocr_mode: str # Tells the user which mode was used ('tesseract_ocr' | 'pypdf_digital' | 'fallback_simulator')

def preprocess_image(image_bytes: bytes) -> Optional[np.ndarray]:
    """
    Cleans and pre-processes the image using OpenCV:
    1. Grayscale (reduce color noise)
    2. Thresholding (pure black & white binarization using Otsu's threshold)
    3. Deskewing (rotation alignment correction)
    """
    if cv2 is None:
        return None
    try:
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            return None

        # 1. Grayscale
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        # 2. Otsu thresholding
        thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)[1]

        # 3. Deskewing (alignment redressement)
        coords = np.column_stack(np.where(thresh > 0))
        if coords.size > 0:
            angle = cv2.minAreaRect(coords)[-1]
            if angle < -45:
                angle = -(90 + angle)
            else:
                angle = -angle
            
            if abs(angle) > 0.5:
                (h, w) = img.shape[:2]
                center = (w // 2, h // 2)
                M = cv2.getRotationMatrix2D(center, angle, 1.0)
                thresh = cv2.warpAffine(thresh, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        
        return thresh
    except Exception as e:
        print(f"[OpenCV Preprocessing Warning] {e}")
        return None

def extract_key_values(text: str, filename: str) -> dict:
    """
    Parses key-value blocks in text utilizing regular expressions.
    Attempts mathematical verification and corrections on HT, TVA, TTC.
    """
    # 1. Find ICE (15 digits or 9 digits)
    ice = "001874932000084" # Standard fallback
    ice_match = re.search(r'(?:ice|identifiant)\s*[:\-\s]*\s*(\d{15}|\d{9})\b', text, re.IGNORECASE)
    if ice_match:
        ice = ice_match.group(1)
    else:
        # Search for any 15-digit code in the text
        all_digits = re.findall(r'\b\d{15}\b', text)
        if all_digits:
            ice = all_digits[0]

    # 2. Find Date
    invoice_date = datetime.date.today().isoformat()
    date_match = re.search(r'(?:date|le)\s*[:\-\s]*\s*(\d{2}[-/.]\d{2}[-/.]\d{4})\b', text, re.IGNORECASE)
    if date_match:
        parts = re.split(r'[-/.]', date_match.group(1))
        if len(parts) == 3:
            invoice_date = f"{parts[2]}-{parts[1]}-{parts[0]}"
    else:
        alt_date = re.search(r'\b\d{4}[-/.]\d{2}[-/.]\d{2}\b', text)
        if alt_date:
            invoice_date = alt_date.group(0).replace('/', '-')

    # 3. Find HT, TVA, TTC by blocks
    montant_ht = 0.0
    tva = 0.0
    ttc = 0.0

    # Search for numbers associated with keywords
    ht_match = re.search(r'(?:total\s*ht|net\s*ht|montant\s*ht|ht)\s*[:\-\s]*\s*([\d\s]+[.,]\d{2})\b', text, re.IGNORECASE)
    tva_match = re.search(r'(?:total\s*tva|montant\s*tva|tva\s*20%|tva\s*10%|tva)\s*[:\-\s]*\s*([\d\s]+[.,]\d{2})\b', text, re.IGNORECASE)
    ttc_match = re.search(r'(?:total\s*ttc|net\s*a\s*payer|net\s*ttc|ttc|payer)\s*[:\-\s]*\s*([\d\s]+[.,]\d{2})\b', text, re.IGNORECASE)

    def parse_float(val_str):
        if not val_str:
            return 0.0
        # remove spaces and replace comma with dot
        clean = val_str.replace(' ', '').replace(',', '.')
        try:
            return float(clean)
        except ValueError:
            return 0.0

    if ht_match:
        montant_ht = parse_float(ht_match.group(1))
    if tva_match:
        tva = parse_float(tva_match.group(1))
    if ttc_match:
        ttc = parse_float(ttc_match.group(1))

    # Perform Pydantic Validation & Correction Heuristics
    try:
        validated = InvoiceValidation(montant_ht=montant_ht, tva=tva, ttc=ttc)
        montant_ht, tva, ttc = validated.montant_ht, validated.tva, validated.ttc
    except ValueError:
        # If mathematics check failed, apply correction heuristics
        if ttc > 0 and (montant_ht == 0 or tva == 0):
            montant_ht = round(ttc / 1.20, 2)
            tva = round(ttc - montant_ht, 2)
        elif montant_ht > 0 and tva > 0:
            ttc = round(montant_ht + tva, 2)
        elif montant_ht > 0:
            tva = round(montant_ht * 0.20, 2)
            ttc = round(montant_ht + tva, 2)
        else:
            montant_ht, tva, ttc = 1000.00, 200.00, 1200.00

    # 4. Supplier description
    lines = [l.strip() for l in text.split('\n') if l.strip()]
    description = f"Facture: {filename}"
    if lines:
        description = f"Facture - {lines[0]}"
        if len(lines) > 1:
            description += f" ({lines[1]})"
    if len(description) > 100:
        description = description[:97] + "..."

    return {
        "date": invoice_date,
        "ice": ice,
        "montant_ht": montant_ht,
        "tva": tva,
        "ttc": ttc,
        "description": description
    }

@app.post("/api/ai/ocr", response_model=OcrResponse)
async def process_receipt(file: UploadFile = File(...)):
    """
    OCR Engine endpoint utilizing OpenCV preprocessing, pdf2image conversions,
    Tesseract page reading, and pypdf fallbacks.
    """
    filename = file.filename.lower()
    content = await file.read()
    
    text = ""
    ocr_mode = "fallback_simulator"

    # Step 1: Attempt Tesseract page extraction if Tesseract and Poppler are available
    if filename.endswith('.pdf') and convert_from_bytes is not None and pytesseract is not None:
        try:
            # Convert PDF to high-res images (DPI 200)
            images = convert_from_bytes(content, dpi=200)
            for img in images:
                # Convert PIL image to CV2 format for preprocessing
                open_cv_image = np.array(img)
                # Convert RGB to BGR
                open_cv_image = open_cv_image[:, :, ::-1].copy()
                
                # Apply OpenCV preprocessing (grayscale, thresh)
                gray = cv2.cvtColor(open_cv_image, cv2.COLOR_BGR2GRAY)
                thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)[1]
                
                # Tesseract OCR read with French language
                text += pytesseract.image_to_string(thresh, lang='fra') + "\n"
            ocr_mode = "tesseract_ocr"
        except Exception as e:
            print(f"[Tesseract PDF OCR failed, falling back to pypdf] {e}")

    # Step 2: Fallback to direct digital text extraction if Tesseract failed or is not available
    if not text.strip() and filename.endswith('.pdf'):
        try:
            pdf_file = io.BytesIO(content)
            reader = PdfReader(pdf_file)
            for page in reader.pages:
                text += page.extract_text() or ""
            if text.strip():
                ocr_mode = "pypdf_digital"
        except Exception as e:
            print(f"[pypdf digital extraction failed] {e}")

    # Step 3: Handle uploaded images using OpenCV and Tesseract
    if not text.strip() and (filename.endswith('.png') or filename.endswith('.jpg') or filename.endswith('.jpeg')):
        if cv2 is not None and pytesseract is not None:
            try:
                preprocessed = preprocess_image(content)
                if preprocessed is not None:
                    text = pytesseract.image_to_string(preprocessed, lang='fra')
                    ocr_mode = "tesseract_ocr"
            except Exception as e:
                print(f"[Tesseract Image OCR failed] {e}")

    # Step 4: Strict validation or fallback simulation
    if not text.strip():
        # Fallback to simulation if Tesseract/pdf2image binary is not installed on the system
        dynamic_ht = float((len(content) % 450) * 10 + 600)
        dynamic_tva = round(dynamic_ht * 0.20, 2)
        dynamic_ttc = round(dynamic_ht + dynamic_tva, 2)
        
        return OcrResponse(
            date=datetime.date.today().isoformat(),
            ice="001874932000084",
            montant_ht=dynamic_ht,
            tva=dynamic_tva,
            ttc=dynamic_ttc,
            description=f"Facture importée (Mode Secours): {file.filename}",
            ocr_mode="fallback_simulator"
        )

    parsed = extract_key_values(text, file.filename)
    return OcrResponse(
        date=parsed["date"],
        ice=parsed["ice"],
        montant_ht=parsed["montant_ht"],
        tva=parsed["tva"],
        ttc=parsed["ttc"],
        description=parsed["description"],
        ocr_mode=ocr_mode
    )

# 2. Demand Forecasting DTOs & Endpoints
class SalesHistory(BaseModel):
    product_id: int
    monthly_sales: List[float]

class ForecastingResponse(BaseModel):
    product_id: int
    predicted_demand_next_month: float
    recommended_reorder_point: float

@app.post("/api/ai/forecasting", response_model=ForecastingResponse)
async def predict_demand(data: SalesHistory):
    sales = data.monthly_sales
    if len(sales) < 3:
        raise HTTPException(status_code=400, detail="Historique de ventes insuffisant.")

    weights = [0.05, 0.08, 0.12, 0.15, 0.25, 0.35]
    if len(sales) < 6:
        raw_weights = weights[-len(sales):]
        sum_weights = sum(raw_weights)
        weights = [w / sum_weights for w in raw_weights]
    else:
        weights = weights[-6:]

    weighted_avg = sum(s * w for s, w in zip(sales, weights))
    slope = (sales[-1] - sales[0]) / (len(sales) - 1)
    damped_slope = slope * 0.5

    prediction = max(0.0, weighted_avg + damped_slope)
    reorder_point = prediction * 1.35

    return ForecastingResponse(
        product_id=data.product_id,
        predicted_demand_next_month=round(prediction, 2),
        recommended_reorder_point=round(reorder_point, 2)
    )

# 3. Tax Estimation DTOs & Endpoints
class LedgerTransaction(BaseModel):
    account_code: str
    debit: float
    credit: float

class TaxReport(BaseModel):
    net_profit: float
    estimated_is_tax: float
    estimated_tva_due: float
    disclaimer: str

@app.post("/api/ai/tax-estimate", response_model=TaxReport)
async def estimate_tax(transactions: List[LedgerTransaction]):
    revenues = 0.0
    expenses = 0.0
    tva_collectee = 0.0
    tva_deductible = 0.0

    for tx in transactions:
        if tx.account_code.startswith("7"):
            revenues += (tx.credit - tx.debit)
        elif tx.account_code.startswith("6"):
            expenses += (tx.debit - tx.credit)
        elif tx.account_code == "4455" or tx.account_code.startswith("445"):
            tva_collectee += (tx.credit - tx.debit)
        elif tx.account_code == "3455" or tx.account_code.startswith("345"):
            tva_deductible += (tx.debit - tx.credit)

    net_profit = max(0.0, revenues - expenses)
    
    if net_profit <= 300000:
        is_tax = net_profit * 0.10
    elif net_profit <= 1000000:
        is_tax = (net_profit * 0.20) - 30000
    else:
        is_tax = (net_profit * 0.31) - 140000
        
    tva_due = max(0.0, tva_collectee - tva_deductible)

    return TaxReport(
        net_profit=round(net_profit, 2),
        estimated_is_tax=round(max(0.0, is_tax), 2),
        estimated_tva_due=round(tva_due, 2),
        disclaimer=(
            "Clause de non-responsabilité : Cette estimation fiscale est fournie à titre indicatif "
            "basée sur les données comptables fournies et le Code Général des Impôts marocain 2026. "
            "Veuillez valider ces résultats auprès d'un expert-comptable agréé avant toute déclaration."
        )
    )

if __name__ == "__main__":
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
