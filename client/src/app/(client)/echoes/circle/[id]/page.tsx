'use client';
import { useParams } from 'next/navigation';
import { EchoExperience } from '@/components/experience/EchoExperience';
export default function Circle(){const {id}=useParams<{id:string}>();return <EchoExperience circleId={id}/>;}
