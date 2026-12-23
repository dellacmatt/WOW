import { mount } from 'svelte';
import 'wowjs/wow.css';
import './style.css';
import App from './App.svelte';

mount(App, { target: document.getElementById('app') });
