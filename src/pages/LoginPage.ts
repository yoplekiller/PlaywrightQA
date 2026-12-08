import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';


export class LoginPage extends BasePage {

    // Locators for login page elements
    private readonly usernameInput: Locator;
    private readonly passwordInput: Locator;
    private readonly submitButton: Locator;
    private readonly signupButton: Locator;
    private readonly naverLoginButton: Locator;
    private readonly kakaoLoginButton: Locator;

    
    constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByRole('textbox', { name: /아이디(를 입력해주세요| 5자 이상 입력)/ });
    this.passwordInput = page.getByRole('textbox', { name: /비밀번호(를 입력해주세요| 10자 이상 입력)/ });
    this.submitButton = page.getByRole('button', { name: /로그인/i });
    this.signupButton = page.getByRole('button', { name: /회원가입/i });
    this.naverLoginButton = page.getByRole('button', { name: /네이버로 계속하기/i });
    this.kakaoLoginButton = page.getByRole('button', { name: /카카오로 계속하기/i });

  }

  async fillUsername(username: string) {
    await this.usernameInput.fill(username);
  }

  async fillPassword(password: string) {
    await this.passwordInput.fill(password);
  }

  async clickSubmit() {
    await this.submitButton.click();
  }

  async login(username: string, password: string) {
    await this.fillUsername(username);
    await this.fillPassword(password);
    await this.clickSubmit();
  }

  // 아이디/비밀번호 불일치 시 뜨는 안내. 어떤 값이 틀렸는지 알려주지 않는 게 정상(계정 존재 여부 노출 방지).
  async expectLoginFailedMessage() {
    await expect(this.page.getByRole('dialog').getByText(/아이디 또는 비밀번호를 확인해주세요/)).toBeVisible({ timeout: 10000 });
  }

  async clickSignup() {
    await this.signupButton.click();
  }
}
