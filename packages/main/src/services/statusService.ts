class StatusService {
  #held = false;

  
  tryBegin(): boolean {
    if (this.#held) return false;
    this.#held = true;
    return true;
  }

  end(): void {
    this.#held = false;
  }

  getStatus(): boolean {
    return this.#held;
  }
}


const Status = new StatusService();
export default Status;
