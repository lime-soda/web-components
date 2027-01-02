import { homePage } from '../lib/home.ts';

export default class {
  data() {
    return { permalink: '/index.html' };
  }

  render() {
    return homePage();
  }
}
