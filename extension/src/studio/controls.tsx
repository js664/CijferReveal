import {createRoot} from 'react-dom/client';
import {BeButton} from '../../shared/beui/Button';
import {NumberTicker} from '../../shared/beui/NumberTicker';

for(const container of document.querySelectorAll<HTMLElement>('[data-beui-button]')){
 const button=container.querySelector('button');
 const variant=container.dataset.beuiButton;
 if(!button||(variant!=='primary'&&variant!=='secondary'&&variant!=='ghost'))continue;

 const focused=document.activeElement===button;
 const decorate=button.querySelector('[aria-hidden="true"]');
 const label=button.lastChild?.textContent?.trim();
 const root=createRoot(container);
 root.render(
  <BeButton variant={variant} data-action={button.dataset.action} ref={focused?element=>element?.focus():undefined}>
   {decorate?<span aria-hidden="true">{decorate.textContent}</span>:null}{decorate?' ':null}{label}
  </BeButton>
 );
}

for(const element of document.querySelectorAll<HTMLElement>('[data-score]')){
 const root=createRoot(element);
 const render=()=>{
  const value=element.dataset.value??'—';
  root.render(<NumberTicker text={value} duration={.24} stagger={.025} blur={false}/>);
 };
 element.setAttribute('data-enhanced','');
 new MutationObserver(render).observe(element,{attributes:true,attributeFilter:['data-value']});
 render();
}
