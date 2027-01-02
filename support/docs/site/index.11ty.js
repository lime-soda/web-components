import { homePage } from '../lib/layout.ts';

export default class {
  data() {
    return { permalink: '/index.html' };
  }

  render() {
    return homePage();
  }
}
