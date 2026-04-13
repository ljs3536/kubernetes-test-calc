# Kubernetes 구조
```
MASTER ------- WORKER (저장공간[postgres+file] + backend)
       ------- WORKER (frontend)
```
```
kubectl get pods -o wide
NAME                             READY   STATUS    RESTARTS   AGE   IP             NODE       NOMINATED NODE   READINESS GATES
postgres-db-8467f59667-2k7hs     1/1     Running   0          45m   10.1.226.100   worker-1   <none>           <none>
calc-backend-7769f847f7-hm5hf    1/1     Running   0          28m   10.1.226.102   worker-1   <none>           <none>
calc-frontend-7fc47d8467-sn8f5   1/1     Running   0          28m   10.1.133.213   worker-2   <none>           <none>
```
1. 지금 당장 Pod의 개수를 늘리면 어떻게 될까?
명령어(kubectl scale deployment calc-backend --replicas=3)를 통해 파드를 늘렸을 때, 각 컴포넌트별로 일어나는 결과는 매우 다릅니다.

프론트엔드 (GUI): 완벽한 스케일 아웃

화면을 그려주는 프론트엔드는 저장하는 데이터(State)가 없습니다. 이를 **Stateless(상태 없음)**라고 합니다. 파드를 3개로 늘리면 사용자의 접속 트래픽이 3곳으로 분산되어 매우 안정적으로 돌아갑니다.

백엔드 (Process) - 파일 저장: 동시성 문제 발생 위험

현재 worker-1에 nodeSelector를 걸어두었기 때문에 늘어난 백엔드 파드 3개가 모두 worker-1에 뜨게 됩니다. 모두가 동일한 /mnt/calc-data/history.txt 파일을 바라봅니다.

작동은 하겠지만, 3개의 파드가 동시에 하나의 텍스트 파일에 쓰기(Write)를 시도하면 글자가 깨지거나 데이터가 유실되는 동시성(Concurrency) 문제가 발생할 확률이 높습니다.

PostgreSQL (DB): 데이터베이스 손상 (치명적)

DB 파드는 지금 구조에서 절대 늘리면 안 됩니다. 두 개 이상의 DB 컨테이너가 하나의 물리 디스크(/mnt/pg-data)를 공유하여 동시에 제어하려고 하면, 파일 락(Lock)이 꼬이면서 데이터베이스가 즉시 깨집니다(Corruption).

2. 현업(Production)에서는 어떻게 구성할까?
대규모 트래픽을 다루는 엔터프라이즈 환경에서는 앞서 말씀드린 동시성 문제와 노드 종속성을 극복하기 위해 저장소를 완전히 분리합니다. 질문자님의 예상대로 쿠버네티스 외부의 스토리지를 활용하는 것이 정석입니다.

① 파일 저장소: 공유 스토리지 (NFS, Ceph 등)

현재 설정하신 ReadWriteOnce(RWO) 방식의 hostPath 대신, **ReadWriteMany(RWX)**를 지원하는 외부 NFS(Network File System) 서버나 전용 스토리지 장비(NAS)를 구축합니다.

이렇게 하면 백엔드 파드가 worker-1에 뜨든 worker-2에 뜨든 상관없이 네트워크를 통해 동일한 스토리지에 안전하게 동시 접근이 가능해집니다.

② 데이터베이스: K8s 외부 분리 또는 Operator 패턴

외부 분리 (가장 일반적): DB는 매우 무겁고 안정성이 최우선입니다. 따라서 K8s 클러스터 외부에 아주 성능이 좋은 물리 서버를 따로 두고 DB를 설치하거나, AWS RDS 같은 클라우드 관리형 DB 서비스를 사용합니다. K8s 내부의 파드들은 외부망을 타고 이 DB에 접속만 합니다.

K8s 내부 사용 (Operator): 굳이 K8s 내부에 DB를 두어야 한다면, 단순 Deployment가 아니라 'DB 복제, 자동 백업, 마스터-슬레이브 자동 전환' 등을 스스로 수행하는 똑똑한 컨트롤러인 **Operator (예: Zalando Postgres Operator)**를 사용하여 고가용성 클러스터를 구축합니다.
