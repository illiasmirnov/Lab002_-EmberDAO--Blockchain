// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "./AccessHub.sol";
import "./EvidenceRegistry.sol";
/// @title DAO proposal lifecycle with auditable model decisions
contract ProposalBook {
    enum State { Pending, Reviewed, Approved, Rejected, Expired, Executed }
    struct Proposal { address author;
        uint64 deadline;
        State state;
        bytes32 evidence;
        bytes32 modelVersion;
        bytes32 inputHash;
        uint16 score;
        }
    AccessHub public immutable hub;
    EvidenceRegistry public immutable registry;
    uint256 public count;
    mapping(uint256 => Proposal) private proposals;
    error Unauthorized();
        error Paused();
        error InvalidDeadline();
        error UnknownProposal();
        error InvalidState();
        error DeadlinePassed();
        error NotExpired();
        error InvalidEvidence();
        error InvalidResult();
    event ProposalCreated(uint256 indexed id,address indexed author,bytes32 evidence,uint64 deadline);
    event StateChanged(uint256 indexed id,State previous,State current);
    event ModelRecorded(uint256 indexed id,uint16 score,bytes32 version,bytes32 inputHash);
    constructor(AccessHub access,EvidenceRegistry evidence) {hub=access;
        registry=evidence;
        }
    modifier active(){if(hub.paused()) { revert Paused();
        }
        _;
        }
    /// @notice Creates a proposal linked to evidence owned by its author.
    function create(bytes32 digest,uint64 deadline) external active returns(uint256 id) {
        if(!hub.members(msg.sender)) { revert Unauthorized();
        }
        if(deadline<=block.timestamp || deadline>block.timestamp+30 days) { revert InvalidDeadline();
        }
        if(!registry.belongsTo(digest,msg.sender)) { revert InvalidEvidence();
        }
        id=++count;
        Proposal storage p=proposals[id];
        p.author=msg.sender;
        p.deadline=deadline;
        p.evidence=digest;
        emit ProposalCreated(id,msg.sender,digest,deadline);
    }
    /// @notice Reads a proposal and its recorded model metadata.
    function get(uint256 id) external view returns(Proposal memory){return _get(id);
        }
    function _get(uint256 id) private view returns(Proposal storage p){p=proposals[id];
        if(p.author==address(0)) { revert UnknownProposal();
        }}
    function _move(uint256 id,Proposal storage p,State next) private {State old=p.state;
        p.state=next;
        emit StateChanged(id,old,next);
        }
    function _before(Proposal storage p) private view {if(block.timestamp>=p.deadline) { revert DeadlinePassed();
        }}
    /// @notice Records one oracle assessment, binding it to the evidence hash.
    function recordModel(uint256 id,uint16 score,bytes32 version,bytes32 inputHash) external active {
        if(msg.sender!=hub.oracle()) { revert Unauthorized();
        }
        Proposal storage p=_get(id);
        if(p.state!=State.Pending) { revert InvalidState();
        }
        _before(p);
        if(score>10000 || version==bytes32(0) || inputHash!=p.evidence) { revert InvalidResult();
        }
        p.score=score;
        p.modelVersion=version;
        p.inputHash=inputHash;
        emit ModelRecorded(id,score,version,inputHash);
        _move(id,p,State.Reviewed);
    }
    /// @notice Admin makes final review decision;
    /// model alone cannot approve.
    function decide(uint256 id,bool approve) external active {
        if(msg.sender!=hub.admin()) { revert Unauthorized();
        }
        Proposal storage p=_get(id);
        if(p.state!=State.Reviewed) { revert InvalidState();
        }
        _before(p);
        if (approve) { _move(id,p,State.Approved);
        } else { _move(id,p,State.Rejected);
        }
    }
    /// @notice Marks approved proposal performed;
    /// no assets are transferred.
    function execute(uint256 id) external active {
        if(msg.sender!=hub.admin()) { revert Unauthorized();
        }
        Proposal storage p=_get(id);
        if(p.state!=State.Approved) { revert InvalidState();
        }
        _before(p);
        _move(id,p,State.Executed);
    }
    /// @notice Closes an unfinished proposal after its deadline.
    function expire(uint256 id) external active {
        Proposal storage p=_get(id);
        if(p.state!=State.Pending && p.state!=State.Reviewed && p.state!=State.Approved) { revert InvalidState();
        }
        if(block.timestamp<p.deadline) { revert NotExpired();
        }
        _move(id,p,State.Expired);
    }
}
