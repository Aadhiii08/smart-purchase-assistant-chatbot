import time
import json
import random
import sys
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from webdriver_manager.chrome import ChromeDriverManager
from bs4 import BeautifulSoup
import mysql.connector

# Database Connection matching db.js
def get_db_connection():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="Aadhi@2004",
        database="chatbot_db"
    )

def init_driver():
    options = Options()
    # options.binary_location = r"C:\Program Files\Google\Chrome\Application\chrome.exe" 
    options.add_argument("--headless") # Reverted to standard headless
    options.add_argument("--window-size=1920,1080")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--disable-gpu")
    options.add_argument("--disable-extensions")
    options.add_argument("--remote-debugging-port=9222") # Sometimes helps
    options.add_argument("user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
    
    options.add_experimental_option("excludeSwitches", ["enable-automation"])
    options.add_experimental_option('useAutomationExtension', False)
    
    try:
        print("Initializing Chrome Driver...")
        service = Service(ChromeDriverManager().install())
        driver = webdriver.Chrome(service=service, options=options)
        print("Driver initialized successfully.")
    except Exception as e:
        print(f"Failed to initialize driver: {e}")
        return None

    try:
        driver.execute_cdp_cmd('Page.addScriptToEvaluateOnNewDocument', {
            'source': '''
                Object.defineProperty(navigator, 'webdriver', {
                    get: () => undefined
                })
            '''
        })
    except: pass
    
    return driver

def scrape_amazon_search(keyword="laptop"):
    driver = init_driver()
    if not driver: return []
    products = []
    
    try:
        url = f"https://www.amazon.in/s?k={keyword}&s=exact-aware-popularity-rank" # Sort by popularity
        print(f"Navigating to {url}")
        driver.get(url)
        time.sleep(random.uniform(2, 4))
        
        soup = BeautifulSoup(driver.page_source, "html.parser")
        items = soup.select('[data-component-type="s-search-result"]')
        print(f"Found {len(items)} items in search.")
        
        limit = 5 # Limit to top 5 for speed
        count = 0
        
        for item in items:
            if count >= limit: break
            try:
                title_el = item.select_one("h2 span")
                if not title_el: continue
                
                title = title_el.text.strip()
                
                # Check link
                link_el = item.select_one("h2 a")
                if not link_el:
                    h2 = item.select_one("h2")
                    if h2 and h2.parent.name == "a": link_el = h2.parent
                
                if not link_el: continue
                
                link = link_el['href']
                if not link.startswith("http"): link = "https://www.amazon.in" + link
                
                # Basic Price (Deal Price)
                price_el = item.select_one(".a-price .a-offscreen")
                if not price_el: price_el = item.select_one(".a-price")
                
                price = 0
                if price_el:
                    p_text = price_el.text.strip().replace('₹', '').replace(',', '')
                    # Extract digits
                    p_clean = "".join(c for c in p_text if c.isdigit() or c == '.')
                    if p_clean: price = float(p_clean)

                # Rating
                rating_el = item.select_one("span[aria-label*='out of 5 stars']")
                rating = "4.0"
                if rating_el:
                    txt = rating_el.get("aria-label") or rating_el.text
                    rating = txt.split(" ")[0].strip()
                else: 
                     # Fallback alt text
                     icon = item.select_one("i.a-icon-star-small span.a-icon-alt")
                     if icon: rating = icon.text.split(" ")[0].strip()

                # Search Result Image
                img_el = item.select_one(".s-image")
                image = img_el['src'] if img_el else ""
                
                # Review Count
                reviews_el = item.select_one("a[aria-label*='ratings']")
                review_count = 0
                if reviews_el:
                    txt = reviews_el.get("aria-label") or reviews_el.text
                    txt = txt.replace(',', '').replace('ratings', '').strip()
                    if txt.isdigit(): review_count = int(txt)

                print(f"Found: {title[:30]}... Price: {price}")
                
                products.append({
                    "title": title,
                    "link": link,
                    "price": price,
                    "image": image,
                    "rating": rating,
                    "review_count": review_count
                })
                count += 1
                
            except Exception as e:
                print(f"Error parsing item: {e}")
                
    except Exception as e:
        print(f"Search failed: {e}")
    finally:
        driver.quit()
        
    return products

def scrape_product_details(url):
    driver = init_driver()
    data = {}
    
    try:
        print(f"Scraping detailed info: {url}")
        driver.get(url)
        time.sleep(random.uniform(3, 5))
        
        soup = BeautifulSoup(driver.page_source, "html.parser")
        
        # MRP (Original Price) - look for .basisPrice
        mrp = 0
        mrp_el = soup.select_one(".basisPrice .a-offscreen, .a-text-price .a-offscreen")
        if mrp_el:
             txt = mrp_el.text.strip().replace('₹', '').replace(',', '')
             if txt:
                 clean = "".join(c for c in txt if c.isdigit() or c == '.')
                 if clean: mrp = float(clean)
        
        # EMI
        emi_start = 0
        emi_el = soup.select_one("#inemi_feature_div .a-size-base, #emiDetails .a-size-base")
        if emi_el:
             # Text like "EMI starts at ₹2,425."
             txt = emi_el.text.replace(',', '')
             import re
             match = re.search(r'₹(\d+)', txt)
             if match:
                 emi_start = float(match.group(1))

        # Technical Details
        details = {}
        tables = soup.select("table tr") # Broad selection to catch all tables
        for row in tables:
            key_el = row.select_one("th, td.label, span.a-text-bold")
            val_el = row.select_one("td, td.value, span") # Generic span might match too much, stick to td if possible
            
            if key_el and val_el:
                key = key_el.text.strip().lower()
                val = val_el.text.strip()
                
                # Refine matching
                if "model name" in key: details["model_name"] = val
                if "screen size" in key: details["screen_size"] = val
                if "processor" in key or "cpu" in key: details["cpu_model"] = val
                if "ram" in key or "memory" in key: details["ram_size"] = val
                if "hard drive" in key or "storage" in key: details["storage"] = val
                if "operating system" in key: details["operating_system"] = val
                if "graphics" in key: details["graphics_card"] = val
                
        # About item
        about = []
        bullets = soup.select("#feature-bullets li span.a-list-item")
        for b in bullets:
            about.append(b.text.strip())
            
        data = {
            "mrp": mrp,
            "emi_start": emi_start,
            "details": details,
            "about_item": "\n".join(about)
        }
        
    except Exception as e:
        print(f"Product scrape failed: {e}")
    finally:
        driver.quit()
        
    return data

def save_to_db(products):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Optional: Clear old products to mimic "Daily Top" freshness
    # cursor.execute("UPDATE products SET is_active=0") 
    
    for p in products:
        print(f"Updating DB: {p['title'][:20]}...")
        
        # Get details
        more_data = scrape_product_details(p['link'])
        d = more_data.get("details", {})
        about = more_data.get("about_item", "")
        mrp = more_data.get("mrp", 0)
        emi = more_data.get("emi_start", 0)
        
        if mrp == 0: mrp = p['price'] * 1.1 # Fallback
        
        try:
            # Check existing by Link (most unique)
            cursor.execute("SELECT id FROM products WHERE amazon_url = %s", (p['link'],))
            existing = cursor.fetchone()
            
            brand = p['title'].split()[0]
            price = p['price']
            
            product_id = None
            
            if existing:
                product_id = existing[0]
                cursor.execute("""
                    UPDATE products SET name=%s, brand=%s, base_price=%s, image_url=%s, rating=%s, is_active=1
                    WHERE id=%s
                """, (p['title'], brand, price, p['image'], p['rating'], product_id))
            else:
                cursor.execute("""
                    INSERT INTO products (name, brand, category, description, base_price, image_url, rating, bestseller, is_active, product_type, amazon_url)
                    VALUES (%s, %s, 'Laptop', %s, %s, %s, %s, 0, 1, 'Electronics', %s)
                """, (p['title'], brand, about, price, p['image'], p['rating'], p['link']))
                product_id = cursor.lastrowid
            
            # Metrics
            cursor.execute("SELECT id FROM product_metrics WHERE product_id = %s", (product_id,))
            if cursor.fetchone():
                 cursor.execute("UPDATE product_metrics SET rating_count=%s WHERE product_id=%s", (p['review_count'], product_id))
            else:
                 cursor.execute("INSERT INTO product_metrics (product_id, rating_count, bought_last_month, review_count) VALUES (%s, %s, 0, 0)", (product_id, p['review_count']))
            
            # Details
            cursor.execute("DELETE FROM product_details WHERE product_id = %s", (product_id,))
            cursor.execute("""
                INSERT INTO product_details (product_id, model_name, screen_size, cpu_model, ram_size, storage, operating_system, graphics_card, special_feature, about_item)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """, (
                product_id, d.get('model_name', 'N/A'), d.get('screen_size', 'N/A'), d.get('cpu_model', 'N/A'),
                d.get('ram_size', 'N/A'), d.get('storage', 'N/A'), d.get('operating_system', 'N/A'),
                d.get('graphics_card', 'N/A'), d.get('special_feature', 'N/A'), about
            ))
            
            # Variant (Price Update)
            cursor.execute("SELECT id FROM product_variants WHERE product_id = %s", (product_id,))
            if not cursor.fetchone():
                cursor.execute("""
                    INSERT INTO product_variants (product_id, color, mrp, offer_price, emi_start, stock)
                    VALUES (%s, 'Standard', %s, %s, %s, 10)
                """, (product_id, mrp, price, emi))
            else:
                cursor.execute("""
                    UPDATE product_variants SET offer_price = %s, mrp = %s, emi_start = %s 
                    WHERE product_id = %s
                """, (price, mrp, emi, product_id))
                
            conn.commit()
            
        except mysql.connector.Error as err:
            print(f"DB Error: {err}")
            
    cursor.close()
    conn.close()

if __name__ == "__main__":
    # Allow passing keyword argument
    keyword = "laptop"
    if len(sys.argv) > 1:
        keyword = sys.argv[1]
        
    print(f"Starting Scraper for: {keyword}")
    prods = scrape_amazon_search(keyword)
    if prods:
        save_to_db(prods)
    else:
        print("No products found.")
