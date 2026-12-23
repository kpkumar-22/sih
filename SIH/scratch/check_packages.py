import sys

print("Python version:", sys.version)

try:
    from selenium import webdriver
    print("Selenium available")
except ImportError:
    print("Selenium NOT available")

try:
    import playwright
    print("Playwright available")
except ImportError:
    print("Playwright NOT available")
