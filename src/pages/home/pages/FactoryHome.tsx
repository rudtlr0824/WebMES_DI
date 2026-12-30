import { useRef, useState } from "react";
import { linkedMenus, useSidebarTabs } from "@/widgets/sidebar/model";
import { Home as Dashboard } from "./home";
import logo from "../assets/daeil/1.jpeg";
import building from "../assets/daeil/ansan.png";
import prep from "../assets/daeil/8.jpeg";
import cnc from "../assets/daeil/9.jpeg";
import uv from "../assets/daeil/12.jpeg";
import co2 from "../assets/daeil/13.jpeg";
import scan from "../assets/daeil/16.jpeg";
import "./factory.scss";

const processes = [
  [prep, "기판 준비", "Stack M/C", "기판과 보조재를 정렬해 드릴 가공을 준비합니다."],
  [cnc, "CNC 드릴", "Drill M/C", "툴과 레이어 조건에 따라 기판에 홀을 가공합니다."],
  [uv, "UV 레이저", "UV Laser", "자외선 레이저로 미세 홀을 가공합니다."],
  [co2, "CO₂ 레이저", "CO₂ Laser", "레이저로 절연층에 비아 홀을 가공합니다."],
  [scan, "치수 검사", "3D Measurement", "측정 장비로 가공한 홀의 위치와 치수를 확인합니다."],
] as const;

function Circuit() {
  return <svg className="factory-traces" aria-hidden="true" viewBox="0 0 470 350" fill="none">
    {Array.from({length:9},(_,i)=>{
      const y=36+i*18;
      return <g key={i} stroke="currentColor" strokeWidth="1.2">
        <path d={`M 485 ${y} H ${367-i*12} l -86 86 h -${52+i*5}`}/>
        <circle cx={229-i*17} cy={y+86} r="4"/>
      </g>;
    })}
  </svg>;
}

export function FactoryHome() {
  const [dashboard, showDashboard] = useState(false);
  const [selected, select] = useState<number>(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const { onSidebarItemSelect } = useSidebarTabs();
  const active = processes[selected];
  return <div className="factory">
    <header className="factory-top">
      <img src={logo} alt="DAEIL"/>
      <strong>대일전자</strong>
      <span>안산공장</span>
      {dashboard && <em>예시 데이터</em>}
      <button type="button" role="switch" aria-checked={dashboard} onClick={()=>showDashboard(!dashboard)}>
        종합 대시보드 <i aria-hidden="true"/>
      </button>
    </header>
    {dashboard ? <Dashboard/> : <main className="factory-main">
      <section className="factory-hero">
        <img className="factory-site" src={building} alt="대일전자 안산공장 전경"/>
        <Circuit/>
        <div className="factory-intro">
          <span>DAEIL ELECTRONICS</span>
          <h1>PCB 정밀 가공</h1>
          <p>대일전자 생산관리시스템</p>
        </div>
      </section>
      <nav className="factory-links" aria-label="업무 바로가기">
        {["3-2","di-sales-order","6-2","6-1","6-3","6-4"].map(id=>{
          const item=linkedMenus.get(id);
          return item && <button key={id} type="button" onClick={()=>onSidebarItemSelect(item)}>
            {item.name}<span aria-hidden="true">↗</span></button>;
        })}
      </nav>
      <section className="factory-process">
        <h2>주요 설비와 공정</h2>
        <div className="factory-gallery">
          {processes.map(([src,title,subtitle],i)=>
            <button type="button" key={title} onClick={()=>{select(i);dialog.current?.showModal();}}>
              <img src={src} alt=""/>
              <span><b>{title}</b><small>{subtitle}</small></span>
            </button>)}
        </div>
      </section>
      <dialog ref={dialog} aria-labelledby="equipment-title" className="factory-dialog">
        <header><h2 id="equipment-title">{active[1]}</h2>
          <button type="button" aria-label="닫기" onClick={()=>dialog.current?.close()}>×</button></header>
        <img src={active[0]} alt={active[2]}/>
        <p>{active[3]}</p>
      </dialog>
    </main>}
  </div>;
}
