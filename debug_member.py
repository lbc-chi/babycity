from playwright.sync_api import sync_playwright
import json

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    
    # 收集网络响应
    responses_data = []
    
    def handle_response(response):
        if '/api/admin/users' in response.url and response.request.method == 'GET':
            try:
                body = response.json()
                responses_data.append({
                    'url': response.url,
                    'status': response.status,
                    'body': body
                })
            except:
                responses_data.append({'url': response.url, 'status': response.status, 'body': None})
    
    page.on('response', handle_response)
    
    # 收集控制台日志
    console_logs = []
    page.on('console', lambda msg: console_logs.append(f"[{msg.type}] {msg.text}"))
    page.on('pageerror', lambda err: console_logs.append(f"[PAGE ERROR] {err}"))
    
    # 登录
    page.goto('http://localhost:8080/login')
    page.wait_for_load_state('networkidle')
    page.fill('input[placeholder*="账号"]', 'admin')
    page.fill('input[placeholder*="密码"]', '123456')
    page.press('input[placeholder*="密码"]', 'Enter')
    page.wait_for_timeout(3000)
    
    # 导航到会员列表
    page.goto('http://localhost:8080/main/user/index')
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(3000)
    
    # 截图
    page.screenshot(path='d:/babycity/debug_member_list.png', full_page=True)
    
    print("=== 网络响应 (/api/admin/users) ===")
    for r in responses_data:
        print(json.dumps(r, ensure_ascii=False, indent=2))
    
    print("\n=== 控制台日志 ===")
    for log in console_logs:
        if 'error' in log.lower() or 'warn' in log.lower() or 'admin/users' in log.lower():
            print(log)
    
    print(f"\n共捕获 {len(responses_data)} 个 /api/admin/users 响应")
    print(f"共 {len(console_logs)} 条控制台日志")
    
    browser.close()
